// The land of the Tama valley (js/tama.js): its hills, the lake, the river and the rice fields, the woods, and the sky over it.
// The ground follows from the road: at each metre a table says how the land lies on either side; the lake bed and the river cut
// into that. Everything is made in small steps (generators), because it is built while somebody drives towards it.
import { THREE, U, GLSL, clamp, rng } from '../kit.js';
import { Sheet } from '../mason.js';
import { TUN } from '../road.js';
import { path, half, nearest, TUBES, PLACE, HIGH, LAKE, ZERO } from '../tama.js';
import { WAYIN } from '../kurokami.js';
import { LEAD } from '../turnoff.js';
import { paintPlants, plantGeometry } from './passland.js';

const { abs, min, max, exp, hypot, floor, sin, cos, round } = Math,
  L = path.len,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;
export const PADDY = -0.55, // the water on the fields
  FOOT = 34; // where the river comes out under the dam

// ---------------------------------------------------------------- how the land lies
/** [s, left, right]: 1 a hill rises there, 0 level ground, -1 it falls to the water */
const LIE = [
  [0, 1, 1],
  [330, 1, 1],
  [440, 0.35, 0.3],
  [780, 0.4, 0.25],
  [1000, 0.85, -0.35],
  [1230, 0.9, -0.25],
  [1290, 0.9, 0.05], // the timber yard
  [1400, 0.9, 0.05],
  [1480, 0.85, 0.7],
  [1900, 0.9, -0.5],
  [2300, 0.8, -0.5],
  [2560, 1, 1],
  [2960, 1, 1],
  [3080, -1, 1], // the lake on the left, all the way round to the dam
  [7560, -1, 1],
  [7650, -1, -1], // the dam
  [8200, -1, -1],
  [8290, 1, -1], // the river on the right, down to the fields
  [9900, 0.9, -1],
  [10250, 0.55, -0.6],
  [10480, 0, 0],
  [L - TUN - 130, 0, 0],
  [L - TUN - 20, 1, 1],
  [L, 1, 1],
];
/** Where the road runs clear of the ground: over the dam and over the red bridge */
export const AIR = [PLACE.dam, PLACE.inlet];
export const inAir = (s, m = 0) => AIR.some(([a, b]) => s > a - m && s < b + m);
const spurs = TUBES.map(([a, b]) => [a - 4, b + 4]);
export function lie(s, side) {
  let i = 0;
  while (i < LIE.length - 2 && s > LIE[i + 1][0]) i++;
  const a = LIE[i],
    b = LIE[i + 1],
    k = side < 0 ? 1 : 2;
  let r = mix(a[k], b[k], step(a[0], b[0], s));
  // a short tunnel runs through a spur that comes down to the water
  for (const [p, q] of spurs) r = mix(r, 1, step(p - 34, p, s) * (1 - step(q, q + 34, s)));
  return r;
}
/** Level ground beside the road for something to stand on: [s, side, half its length, how deep] */
export const PADS = [
  [PLACE.yard, 1, 44, 34],
  [PLACE.shrine, -1, 7, 5],
  [PLACE.inn, -1, 30, 17],
  [PLACE.mountain, 1, 12, 46],
  [PLACE.vending, 1, 12, 9],
  [9330, 1, 26, 12],
  [560, -1, 22, 20],
  [640, 1, 24, 22],
];
/** How much of a pad there is at s: [0 to 1, depth] */
export function pad(s, side) {
  let k = 0,
    deep = 0;
  for (const [m, d, l, w] of PADS)
    if (d === side) {
      const q = 1 - step(l, l + 9, abs(s - m));
      if (q > k) ((k = q), (deep = w));
    }
  return [k, deep];
}
/** How high the wall at the edge of the road stands: a stone wall where the hill comes down to it, else a low kerb */
export function wall(s, side) {
  const r = lie(s, side);
  return (
    0.13 +
    0.11 * step(0.12, 0.3, abs(r)) +
    2.3 * step(0.5, 0.85, r) * (1 - pad(s, side)[0]) * (0.84 + 0.16 * sin(s / 21)) * (s > TUN + 6 && s < L - TUN - 6 ? 1 : 0)
  );
}

/** The river: [x, z] from under the dam to where it leaves the valley */
export const RIVER = [
  [3240, -20],
  [2985, -170],
  [2908, -310],
  [3022, -600],
  [2892, -890],
  [3010, -1180],
  [2868, -1480],
  [3000, -1790],
  [2960, -2090],
  [3160, -2310],
  [3460, -2440],
  [3900, -2480],
].map(([x, z]) => [x + ZERO[0], z + ZERO[1]]);
const RUN = [0];
for (let i = 1; i < RIVER.length; i++) RUN.push(RUN[i - 1] + hypot(RIVER[i][0] - RIVER[i - 1][0], RIVER[i][1] - RIVER[i - 1][1]));
/** The river's surface t metres down from the dam */
export const riverY = t => mix(FOOT, -3.2, step(0, 1, clamp(t / RUN[8], 0, 1)) * 0.35 + 0.65 * clamp(t / RUN[8], 0, 1));
/** [metres to the middle of the river, metres along it] */
export function toRiver(x, z) {
  let d = 1e9,
    t = 0;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [ax, az] = RIVER[i],
      [bx, bz] = RIVER[i + 1],
      ux = bx - ax,
      uz = bz - az,
      k = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1),
      q = hypot(x - ax - ux * k, z - az - uz * k);
    if (q < d) ((d = q), (t = RUN[i] + (RUN[i + 1] - RUN[i]) * k));
  }
  return [d, t];
}
/** Down to where the land falls beside the road at s */
function floorAt(s) {
  if (s > 2900 && s < PLACE.dam[0] + 40) return LAKE - 13;
  if (s < 2900) return path.y(s) - 34;
  const p = path.at(clamp(s, PLACE.dam[1], 10500));
  return min(riverY(toRiver(p.x, p.z)[1]), p.y - 1.5);
}
/** The village stands on dry ground: 1 where there is no water in the fields, d metres from the road at s */
export const dry = (s, d) =>
  step(PLACE.village[0] - 60, PLACE.village[0] - 30, s) *
  (1 - step(PLACE.village[1] + 30, PLACE.village[1] + 60, s)) *
  (1 - step(46, 58, d));
/** What the ground does V[0] metres outside the edge of the road, against the road's height: into V[1]. o: which sample of the
 *  road (see SAMPLE), r: the column that says how it lies there. (`land` asks this a hundred times for one place, and every
 *  number handed over in the usual way is a little garbage: a thousand megabytes for the valley) */
const V = new Float64Array(2);
function lies(o, r) {
  const d = V[0],
    y = SAMPLE[o + 2],
    bed = SAMPLE[o + 8],
    flat = SAMPLE[o + 9],
    lie = SAMPLE[o + r],
    up = max(0, lie),
    down = max(0, -lie);
  let h = 2.3 * step(0.45, 0.8, lie) * step(-0.2, 0.4, d) + 105 * (1 - exp((-d * 0.6 * up) / 105));
  if (down) {
    const deep = max(1, y - bed);
    h -= deep * (1 - exp((-d * 0.85 * down) / deep));
    if (bed > LAKE || bed < LAKE - 14) h += 95 * step(120, 340, d) * down; // the far bank
  }
  if (flat > 0) h = mix(h, -1.25 * step(1.5, 7, d) * (1 - dry(SAMPLE[o + 11], d)) + 62 * step(330, 560, d), flat);
  V[1] = h;
}

/** The side road up to Mt Kurokami in a cutting of its own: its height at a place and how far that is outside its edge, or null */
const way = { y: 0, out: 0, d: 0 };
export function onWay(x, z) {
  const [d, l] = WAYIN.local(x, z);
  if (d < 5 || d > WAYIN.out + 60 || abs(l) > 70) return null;
  const s = LEAD + min(d, WAYIN.out + 30);
  way.y = WAYIN.path.y(s) + WAYIN.lean(s) * clamp(l, -24, 24);
  way.out = max(0, abs(l) - (d < 20 ? WAYIN.half(s, l < 0 ? -1 : 1) : WAYIN.wide));
  way.d = d;
  return way;
}
const hash = (x, z) => {
    const q = sin(x * 127.1 + z * 311.7) * 43758.5453;
    return q - floor(q);
  },
  noise = (x, z) => {
    const i = floor(x),
      j = floor(z),
      f = x - i,
      g = z - j,
      u = f * f * (3 - 2 * f),
      v = g * g * (3 - 2 * g);
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
  };
export { noise };
/** The road every 12 m, twelve numbers each: x, z, y, half width, cos and sin of its heading, how the land lies left and right,
 *  how deep it falls, fields, over water, s */
let SAMPLE = null;
const WIDE = 12;
function samples() {
  if (SAMPLE) return SAMPLE;
  const l = [];
  for (let s = TUN - 30; s <= L - TUN + 30; s += 12) {
    const p = path.at(s),
      air = inAir(s, -6) ? 1 : 0;
    l.push(
      p.x,
      p.z,
      p.y,
      half(s),
      cos(p.a),
      sin(p.a),
      lie(s, -1),
      lie(s, 1),
      floorAt(s),
      step(10420, 10560, s) * (1 - step(L - TUN - 150, L - TUN - 40, s)),
      air,
      s,
    );
  }
  return (SAMPLE = new Float64Array(l));
}
const REACH = 430,
  CELL = 80,
  lists = new Map();
/** The samples round a place, as where they begin in SAMPLE */
function near(x, z) {
  const i = floor(x / CELL),
    j = floor(z / CELL),
    k = i * 4096 + j;
  let l = lists.get(k);
  if (!l) {
    const cx = (i + 0.5) * CELL,
      cz = (j + 0.5) * CELL,
      A = samples();
    l = [];
    for (let o = 0; o < A.length; o += WIDE) if ((A[o] - cx) ** 2 + (A[o + 1] - cz) ** 2 < (REACH + 60) ** 2) l.push(o);
    lists.set(k, l);
  }
  return l;
}
/** [height of the ground at a place in the world, height of the road beside it, metres to its middle, its s, how far from any road] */
export function land(x, z) {
  let sum = 0,
    hs = 0,
    ys = 0,
    dn = 1e9,
    sn = 0;
  const round_ = near(x, z);
  for (let i = 0; i < round_.length; i++) {
    const o = round_[i],
      dx = x - SAMPLE[o],
      dz = z - SAMPLE[o + 1],
      q = dx * dx + dz * dz;
    if (q > REACH * REACH) continue;
    const d = Math.sqrt(q),
      k = 1 / ((q + 40) * (q + 40)),
      side = dx * SAMPLE[o + 4] + dz * SAMPLE[o + 5]; // metres to the right
    if (d < dn) ((dn = d), (sn = SAMPLE[o + 11]));
    sum += k;
    ys += k * SAMPLE[o + 2];
    // straight ahead or behind it counts as a little of both sides
    const t = clamp(side / (d + 0.01) + 0.5, 0, 1),
      out = max(0, d - SAMPLE[o + 3]);
    let h;
    if (SAMPLE[o + 10]) h = SAMPLE[o + 8] - SAMPLE[o + 2] + (SAMPLE[o + 7] > 0 && side > 0 ? 60 * step(70, 210, out) : 0);
    else {
      let l = 0,
        r = 0;
      V[0] = out;
      if (t < 1) (lies(o, 6), (l = V[1] * (1 - t)));
      if (t > 0) (lies(o, 7), (r = V[1] * t));
      h = l + r;
    }
    hs += k * (SAMPLE[o + 2] + h);
  }
  if (!sum) return [70, 0, 1e3, 0];
  let h = hs / sum,
    y = ys / sum;
  const n = dn < 34 ? nearest(x, z) : null;
  if (n && !inAir(n.s, 1)) {
    const p = path.at(n.s),
      lat = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a),
      side = lat < 0 ? -1 : 1,
      w = half(n.s, side),
      d = max(0, n.d - w),
      tall = wall(n.s, side),
      [k, deep] = pad(n.s, side),
      flat = step(10420, 10560, n.s) * (1 - step(L - TUN - 150, L - TUN - 40, n.s)),
      t = step(7, 24, d);
    const stone = step(0.3, 1.4, tall);
    let g = p.y + mix(mix(-0.1 - d * 0.3 - d * d * 0.012, -0.05 - 1.2 * step(1.5, 7, d) * (1 - dry(n.s, d)), flat), tall + d * 0.5, stone);
    if (k) g = mix(g, p.y - 0.06 + max(0, d - deep) * (lie(n.s, side) > 0 ? 0.8 : -0.8), k);
    h = mix(g, h, k ? step(deep + 2, deep + 26, d) : t);
    y = mix(p.y, y, t);
    dn = n.d;
    sn = n.s;
    // the hill over a tunnel
    const roof = max(...tubes.map(([a, b]) => min(n.s - a, b - n.s)));
    if (roof > 1) h = max(h, p.y + 9.4 + min(14, roof * 0.35) - max(0, d - 12) * 0.1);
  }
  const rough = step(9, 46, dn) * (1 - 0.92 * step(10440, 10600, sn) * (1 - step(L - TUN - 150, L - TUN - 60, sn)) * (dn < 340 ? 1 : 0));
  h += rough * ((noise(x / 41, z / 41) - 0.5) * 11 + (noise(x / 14, z / 14) - 0.5) * 2.6);
  const q = dn > 5 && abs(sn - PLACE.mountain) < 190 ? onWay(x, z) : null;
  if (q) {
    if (q.d < WAYIN.out) {
      if (dn > 12) h = min(h, q.y - 0.08 + q.out * 0.06 + max(0, q.out - 3) * 0.72);
    } else h = max(h, q.y + 9.6 + min(12, (q.d - WAYIN.out) * 0.4) - max(0, q.out - 8) * 0.35);
  }
  if (z < 60 + ZERO[1]) {
    const [d, t] = toRiver(x, z);
    if (d < 130) h = min(h, riverY(t) - 1.4 + max(0, d - 9) * 0.62 + max(0, d - 34) * 0.7);
  }
  return [h, y, dn, sn];
}
const tubes = [...TUBES.map(t => [t[0], t[1]]), [-1e4, TUN], [L - TUN, 1e6]];

// ---------------------------------------------------------------- the sky, and what the water shows of it
/** heaven(r): what this place adds to the night sky in direction r: rgb, and how much of the sky a mountain hides (a) */
export const HEAVEN = /* glsl */ `
  float ridgeAt(vec2 a,float k){ return .5*vnoise(a*2.3+k)+.3*vnoise(a*5.1+k*1.7)+.13*vnoise(a*13.+k)+.05*vnoise(a*47.+k)+.02*vnoise(a*160.+k); }
  vec4 heaven(vec3 r){ vec2 a=normalize(r.xz+1e-5); float e=r.y/length(r.xz+1e-5), clear=(1.-uMist)*(1.-.8*uStorm)*(1.-uDay)*(1.-.7*uRain);
    float city=pow(max(dot(a,vec2(-.96,-.27)),0.),5.); vec3 glow=(vec3(.34,.15,.085)*exp(-max(e,0.)*11.)+vec3(.10,.05,.06)*exp(-max(e,0.)*4.))*city;
    vec3 n=vec3(.62,.38,-.69); float m=dot(r,n), band=exp(-m*m*26.), up=smoothstep(.03,.3,r.y); vec2 q=vec2(dot(r,vec3(.74,.0,.67)),m)*5.; float cl=vnoise(q*1.4+3.)*.6+vnoise(q*4.1)*.4, lane=smoothstep(.12,.0,abs(m+.03+.07*(vnoise(q*1.1+9.)-.5)))*smoothstep(.35,.7,vnoise(q*2.2+20.));
    vec3 c=(vec3(.075,.078,.13)*(.35+1.1*cl)*band+vec3(.05,.03,.035)*band*band*cl)*(1.-.75*lane)*up;
    vec2 g=vec2(atan(r.x,r.z)*210.,r.y*230.),id=floor(g),f=fract(g)-.5; float h=h21(id+17.); c+=vec3(.75,.84,1.)*step(.955-.05*band,h)*smoothstep(.36,.0,length(f))*(.16+.5*h21(id+5.))*up*(1.-.6*lane);
    c=c*clear+glow*(1.-uDay);
    float back=.085+.15*ridgeAt(a,3.), front=.02+.115*ridgeAt(a*1.3,31.); float w=fwidth(e)+.0008, rb=1.-smoothstep(back-w,back+w,e), rf=1.-smoothstep(front-w,front+w,e);
    vec3 fc=skyCol(vec3(r.x,.03,r.z)); vec3 far=mix(vec3(.011,.016,.034),fc,.42)+glow*.2, close=mix(vec3(.005,.008,.016),fc,.2)+glow*.04;
    c=mix(c,far,rb); c=mix(c,close,rf); return vec4(c,max(rb,rf))*vec4(vec3(1.-uTun),1.); }`;
let skyMat = null;
/** Over the sky everybody has: more stars, the Milky Way, two rows of mountains, the glow of the city low in the east */
export function buildSky() {
  skyMat ||= Object.assign(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U },
      vertexShader:
        'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
      fragmentShader: `precision highp float; varying vec3 d; ${GLSL} ${HEAVEN} void main(){ gl_FragColor=heaven(normalize(d)); }`,
    }),
    { userData: { kept: true } },
  );
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skyMat);
  o.frustumCulled = false;
  o.renderOrder = -99;
  return o;
}
const WATER = (
  kind,
  mirror,
) => `precision highp float; varying vec3 vP; varying vec2 vU; uniform vec4 uGleam[10]; uniform vec3 uGleamCol[10]; ${mirror ? 'uniform sampler2D uRefl; uniform float uRefOn; uniform mat4 uReflMat;' : ''} ${GLSL} ${HEAVEN}
  float stars(vec3 r){ vec2 q=vec2(atan(r.x,r.z)*95.,r.y*110.),id=floor(q),f=fract(q)-.5; float h=h21(id); return step(.965,h)*smoothstep(.36,.0,length(f))*smoothstep(.02,.4,r.y)*(h>.99?1.8:.7)*(1.-uDay)*(1.-uMist)*(1.-uStorm); }
  void main(){ if(uMirror>.5) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 R0=I/d; float t=uTime;
    ${
      kind === 'river'
        ? `vec2 q=vec2(vU.x,vU.y-t*1.7); float a1=vnoise(q*vec2(.5,.16)),a2=vnoise(vec2(vU.x*1.7,vU.y*.5-t*1.3)); vec3 N=normalize(vec3((a2-.5)*.5,1.,(vnoise(q*vec2(.9,.4)+7.)-.5)*.5)); float foam=smoothstep(.56,.8,a1*.6+a2*.45)*.8+.35*smoothstep(5.5,8.,abs(vU.x));`
        : `vec2 q=vP.xz; float calm=${kind === 'paddy' ? '.0022' : '.012'}; float g=${kind === 'paddy' ? '1.' : 'smoothstep(.3,.75,vnoise(q*.011+t*.02))*1.2+.25'}; float n1=vnoise(q*.7+t*.35)+vnoise(q*1.9-t*.5)*.6-.8, n2=vnoise(q.yx*.7+4.-t*.3)+vnoise(q.yx*1.9+t*.45)*.6-.8; vec3 N=normalize(vec3(n1*calm*g,1.,n2*calm*g)); float foam=0.;`
    }
    vec3 V=-R0,R=reflect(R0,N); R.y=abs(R.y); float c=clamp(dot(V,N),0.,1.), fr=.05+.95*pow(1.-c,${kind === 'paddy' ? '3.' : '4.'});
    vec4 hv=heaven(R); vec3 sk=(skyCol(R)+vec3(.8,.88,1.)*stars(R)*1.15)*(1.-hv.a)+hv.rgb; float md=max(dot(R,uMoon),0.); sk+=(vec3(1.,.86,.62)*1.5*smoothstep(.99885,.99905,md)*(1.-hv.a)+vec3(.42,.4,.55)*(pow(md,420.)*.5+pow(md,40.)*.09))*(1.-uTun)*(1.-uMist);
    ${mirror ? `if(uRefOn>.01){ vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w+N.xz*.35; vec3 rc=min(texture2D(uRefl,clamp(ru,.002,.998)).rgb,vec3(6.)); vec3 ex=skyCol(R)*(1.-hv.a)+hv.rgb; float same=1.-smoothstep(.012,.05,abs(dot(rc-ex,vec3(.33)))); sk=mix(sk,mix(rc,sk,same),uRefOn*smoothstep(420.,300.,d)); }` : ''}
    vec3 body=${kind === 'paddy' ? 'vec3(.012,.012,.014)' : 'vec3(.004,.011,.018)'}; vec3 spec,l=lampLight(vP,N,V,.95,spec); vec3 lit=l+headLight(vP,vec3(0.,1.,0.))*.6+mix(uAmb[1],uAmb[0],.9);
    vec3 col=body*(1.+3.*lit)+sk*fr*${kind === 'paddy' ? '1.15' : '1.05'}+spec*.22;
    for(int i=0;i<10;i++){ vec3 D=uGleam[i].xyz-vP; float dl=length(D); D/=dl; float across=dot(R,normalize(vec3(D.z,0.,-D.x))), along=R.y-D.y; if(dot(R.xz,D.xz)<=0.) continue; float s=exp(-across*across*${kind === 'lake' ? '9000.' : '16000.'}-along*along*${kind === 'lake' ? '260.' : '1400.'}); col+=uGleamCol[i]*s*uGleam[i].w*(.55+.45*vnoise(vec2(vP.x*1.3+vP.z*1.1,t*1.4))); }
    col=mix(col,vec3(.20,.23,.30)*(lit*1.4+.05),foam);
    ${
      kind === 'paddy'
        ? `vec2 u=vec2(vP.x*.9945+vP.z*.1045,vP.z*.9945-vP.x*.1045); vec2 cell=vec2(31.,57.), k=floor(u/cell), w=u-k*cell; float kind=h21(k+3.); vec2 e=min(w,cell-w); float edge=min(e.x,e.y), aw=fwidth(edge)*.8+.02;
      float dyke=1.-smoothstep(.55-aw,.62+aw,edge+.12*(vnoise(u*1.7)-.5)); float path_=1.-smoothstep(1.4,1.5,min(e.x,99.)); 
      vec2 r=u/vec2(.3,.18); float row=abs(fract(u.x/.62)-.5), near=1.-smoothstep(18.,70.,d); float tuft=step(.42,h21(floor(vec2(u.x/.62,u.y/.21))))*smoothstep(.2,.06,row+.08*(vnoise(u*9.)-.5)); float grown=.25+.6*h21(k+9.); float cover_=mix(.26,tuft,near)*grown*step(.22,kind)*(1.-dyke);
      vec3 grass=vec3(.045,.075,.028)*(.6+.8*vnoise(u*3.1)); vec3 gl=lit*1.15; col=mix(col,vec3(.05,.10,.03)*(gl+.12),cover_*(.55+.35*near)); col=mix(col,grass*(gl+.08),dyke);`
        : ''
    }
    float lie=${kind === 'lake' ? 'exp(-pow(d/260.,1.4))' : '1.'}; vec3 mc=vec3(.045,.052,.095)+vec3(.04,.022,.016)*max(0.,-R0.x); float mi=${kind === 'lake' ? '(1.-lie)*smoothstep(.32,.8,vnoise(vP.xz*.006+t*.008)*.7+vnoise(vP.xz*.021-t*.012)*.5)*.3' : kind === 'paddy' ? 'smoothstep(70.,330.,d)*smoothstep(.35,.85,vnoise(vP.xz*.009+t*.006)*.7+vnoise(vP.xz*.03)*.4)*.22' : '0.'};
    col=mix(col,mc,mi); gl_FragColor=vec4(mix(col,fogCol(R0),fogAmt(d,vP.y)),1.); }`;
export const GLEAM = {
  uGleam: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -999, 0, 0)) },
  uGleamCol: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) },
};
const waters = {};
/** The water of the lake, the river or the fields. The fields also show what the mirror in the road shows, so houses, poles and
 *  the train stand in them upside down */
export function water(kind) {
  return (waters[kind] ||= Object.assign(
    new THREE.ShaderMaterial({
      uniforms: {
        ...U,
        ...GLEAM,
        uRefl: { value: null },
        uRefOn: { value: 0 },
        uReflMat: { value: new THREE.Matrix4() },
      },
      vertexShader: `varying vec3 vP; varying vec2 vU; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: WATER(kind, kind === 'paddy'),
    }),
    { userData: { kept: true } },
  ));
}

// ---------------------------------------------------------------- the ground and the plants
const HAZE = /* glsl */ `
  float hollow(vec3 P,float ref){ float n=vnoise(P.xz*.019+uTime*vec2(.012,.004)),m=vnoise(P.xz*.055-uTime*vec2(.008,.016)); float d=distance(P,cameraPosition); return smoothstep(-3.,-17.,P.y-ref+(n-.5)*12.)*(.5+.5*m)*(1.-exp(-d/55.)); }
  vec3 haze(vec3 c,vec3 P,float ref){ vec3 I=P-cameraPosition; float d=length(I); c=mix(c,vec3(.075,.083,.14)+vec3(.06,.03,.02)*max(0.,-I.x/d),hollow(P,ref)*.7); return mix(c,fogCol(I/d),fogAmt(d,P.y)); }`;
let soil = null,
  leaves = null;
/** Ground (kind 0), stone walls (1), concrete (2), gravel and beaten earth (3). uv of a wall: metres along and up it */
export function landMaterial() {
  return (soil ||= Object.assign(
    new THREE.ShaderMaterial({
      uniforms: { ...U },
      vertexShader: `attribute vec4 more; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vM; void main(){ vP=position; vN=normal; vUv=uv; vM=more; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vM; ${GLSL} ${HAZE}
    void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 N=normalize(vN),I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,alb; vec2 g=vP.xz+vP.y*vec2(.8,-.7); float n1=vnoise(g*.32),n2=vnoise(g*2.1),n3=h21(floor(g*13.)); float near=1.-smoothstep(20.,70.,d);
      if(vM.x<.5){ alb=mix(vec3(.05,.045,.028),vec3(.038,.072,.03),smoothstep(.25,.65,n1*.6+n2*.4)); alb=mix(alb,vec3(.12,.065,.03),step(.94,n3)*near*.45*(1.-vM.z)); alb=mix(alb,vec3(.055,.095,.035),step(.72,h21(floor(g*14.)+31.))*near*.6); alb*=.7+.6*n2; N=normalize(N+vec3(n2-.5,0.,vnoise(g.yx*2.3+5.)-.5)*.7*near); }
      else if(vM.x<1.5){ // laid stones: courses, each a shade of its own, moss from the top down
        vec2 q=vUv*vec2(1.7,2.5); q.x+=.5*mod(floor(q.y),2.)+.3*h11(floor(q.y)); vec2 id=floor(q),f=fract(q); f+=(vec2(h21(id),h21(id+7.))-.5)*.12; float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), gap=1.-smoothstep(.02,.10+fwidth(q.x),e); float far=smoothstep(.25,.7,fwidth(q.x));
        alb=vec3(.19,.185,.18)*(.55+.75*h21(id+3.))*(.8+.4*n2); alb*=1.-.72*mix(gap,.25,far); N=normalize(N+vec3(f.x-.5,0.,f.y-.5)*.35*(1.-far)); float top=vM.y-vUv.y; float moss=smoothstep(.35,.75,vnoise(vUv*vec2(1.1,.8))*.55+vnoise(vUv*4.3)*.3+.5*exp(-top*1.6)+.3*exp(-vUv.y*2.4)); alb=mix(alb,mix(vec3(.05,.085,.03),vec3(.10,.13,.045),n2),moss*.8); }
      else if(vM.x<2.5){ alb=vec3(.17,.165,.18)*(.75+.4*n2); alb=mix(alb,vec3(.06,.085,.035),smoothstep(.55,.8,n1*.5+n2*.5)*.55); }
      else { alb=mix(vec3(.13,.115,.095),vec3(.085,.075,.06),n1)*(.7+.5*n3); alb=mix(alb,vec3(.05,.08,.03),smoothstep(.6,.8,n1*.4+n2*.6)*.7); }
      float snow=0.; if(season()){ float fallen=step(.6,n3)*step(vM.x,.5)*near; alb=mix(alb,vec3(.42,.2,.015),fallen*uSeason.y); alb=mix(alb,vec3(.27,.12,.14),fallen*uSeason.z*step(.93,n3)); snow=smoothstep(.45,.85,N.y)*smoothstep(.22,.42,n1*.5+n2*.3+.25)*uSeason.x; alb=mix(alb,vec3(.34,.39,.56),snow); }
      vec3 s,l=mix(uAmb[1],uAmb[0],N.y*.5+.5)*(1.-.7*uTun)+uMoonCol*1.9*max(dot(N,uMoon),0.)*(1.-uTun)+vec3(.05,.02,.016)*max(0.,-N.x)+lampLight(vP,N,V,.1,s)*1.15+headLight(vP,N)*1.35; l=l/(1.+.2*max(l.r,max(l.g,l.b)));
      vec3 c=alb*l*1.9+s*alb*.6+vec3(.012,.018,.044)*snow; gl_FragColor=vec4(haze(c,vP,vM.w),1.); }`,
    }),
    { userData: { kept: true } },
  ));
}
export function leafMaterial() {
  return (leaves ||= Object.assign(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U, uMap: { value: null } },
      vertexShader: `attribute vec4 inst; varying vec3 vP,vR; varying vec2 vUv; varying vec4 vI; varying float vH; uniform float uTime;
    void main(){ vec4 w=instanceMatrix*vec4(position,1.); vec3 o=instanceMatrix[3].xyz; float h=w.y-o.y; w.x+=sin(uTime*.9+inst.y*40.+o.x*.1)*h*h*.0008; vR=vec3(w.x-o.x,h*.10+.4,w.z-o.z); vH=uv.y; vUv=vec2((uv.x+floor(inst.x+.5))/6.,uv.y); vP=w.xyz; vI=inst; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `precision highp float; varying vec3 vP,vR; varying vec2 vUv; varying vec4 vI; varying float vH; uniform sampler2D uMap; ${GLSL} ${HAZE}
    void main(){ if(uMirror>.5&&vP.y<.03) discard; vec4 t=texture2D(uMap,vUv); if(t.a<.42) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,N=normalize(normalize(vR)*1.1+V*.55); float k=vI.x,v=t.r;
      vec3 a= k<1.5?mix(vec3(.04,.082,.05),vec3(.075,.10,.04),vI.y): k<2.5?mix(vec3(.10,.15,.045),vec3(.17,.17,.06),vI.y): k<3.5?mix(vec3(.06,.10,.035),vec3(.17,.085,.03),step(.8,vI.y)*vI.y): k<4.5?mix(vec3(.10,.12,.05),vec3(.30,.27,.2),smoothstep(.6,.8,v)): vec3(.07,.13,.04);
      vec3 frost=vec3(0.); if(season()){ if(k>2.5&&k<3.5){ a=mix(a,mix(vec3(.5,.17,.3),vec3(.62,.36,.44),vI.y),uSeason.z); a=mix(a,mix(vec3(.36,.05,.015),vec3(.46,.25,.01),vI.y),uSeason.y); a=mix(a,vec3(.05,.12,.06),uSeason.w); frost=vec3(.03,.012,.018)*v*uSeason.z; }
        float white=smoothstep(.38,.72,v+.25*vH-.1+.2*(vnoise(vUv*vec2(70.,48.))-.5))*uSeason.x; a=mix(a,vec3(.26,.31,.48),white); frost+=vec3(.012,.018,.046)*white; }
      vec3 alb=a*(.25+1.7*v*v+.25*v); float deep=k<3.5?mix(.35,1.,smoothstep(0.,.7,vH)):1.; vec3 s,l=(mix(uAmb[1],uAmb[0],N.y*.5+.5)*deep+uMoonCol*2.6*max(dot(N,uMoon),0.)*deep)*(1.-uTun)+vec3(.06,.024,.018)*max(0.,-N.x)*deep+lampLight(vP,N,V,0.,s)*1.25+headLight(vP,N)*1.5; l=l/(1.+.18*max(l.r,max(l.g,l.b)));
      gl_FragColor=vec4(haze(alb*l*2.1+frost,vP,vI.z),1.); }`,
    }),
    { userData: { kept: true } },
  ));
}
/** The materials of the land, for the start of the campaign: drawn once, so that no visit waits for a shader */
export function landSample() {
  const g = plantGeometry(2),
    o = new THREE.InstancedMesh(g, leafMaterial(), 1);
  g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  return [landMaterial(), o, water('lake'), water('paddy'), water('river'), buildSky().material];
}

const BIG = 40, // squares of the far ground, and into how many each is cut beside the road
  CUT = 4;
/** The ground beside the road from a to b: far squares 40 m wide, near ones 10. done: a set shared by all parts, so that no square is laid twice */
const DIAG = (BIG / CUT) * 1.42; // from corner to corner of the smallest square
export function* ground(add, a, b, done) {
  const mat = landMaterial(),
    fine = new Set(),
    list = new Map(),
    key = (i, j) => (i + 512) * 2048 + j + 1024,
    cache = new Map();
  // which squares: those nearer to this stretch than any other part has taken
  for (let s = max(a, TUN - 20); s < min(b, L - TUN + 20); s += 20) {
    const p = path.at(s),
      I = floor(p.x / BIG),
      J = floor(p.z / BIG);
    for (let i = -13; i <= 13; i++)
      for (let j = -13; j <= 13; j++) {
        const q = hypot((I + i + 0.5) * BIG - p.x, (J + j + 0.5) * BIG - p.z);
        if (q > 520) continue;
        const k = key(I + i, J + j);
        if (done.has(k)) continue;
        done.add(k);
        list.set(k, [I + i, J + j]);
      }
  }
  yield;
  // near squares are found from the whole road, so that parts fit together at their seams
  const isFine = (i, j) => {
    const k = key(i, j);
    if (fine.has(k)) return true;
    if (fine.has(-k)) return false;
    const x = (i + 0.5) * BIG,
      z = (j + 0.5) * BIG,
      r = (BIG * 0.7 + 30) ** 2,
      yes = near(x, z).some(o => (SAMPLE[o] - x) ** 2 + (SAMPLE[o + 1] - z) ** 2 < r);
    fine.add(yes ? k : -k);
    return yes;
  };
  const at = (i, j) => {
    // corners in units of a cut
    const k = (i + 2048) * 8192 + j + 4096;
    let v = cache.get(k);
    if (!v) {
      const x = (i * BIG) / CUT,
        z = (j * BIG) / CUT,
        [h, ref, d, s] = land(x, z);
      v = [x, h, z, ref, d, s];
      if (d < 40 && !inAir(s, 1) && !tubes.some(([p, q]) => s > p + 1 && s < q - 1)) {
        // under the road and its verge the ground stays out of the way
        const p = path.at(s),
          side = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a) < 0 ? -1 : 1;
        const out = d - half(s, side);
        const steep = max(wall(s - 14, side), wall(s, side), wall(s + 14, side)) > 0.35;
        if (out < (steep ? 8.6 : 3.2)) v[1] = min(h, p.y - 2.4);
        else if (steep && out < DIAG - 0.5)
          v[1] = min(h, p.y - 2.4 + (2.4 * DIAG) / (DIAG - out + 0.3)); // its slope down to the next corner must not come out through the wall
        else if (out < 8.6) v[1] = h - 0.35; // the verge lies over it there
      }
      // and under the side road
      const q = abs(s - PLACE.mountain) < 190 ? onWay(x, z) : null;
      if (q && q.d > 7 && q.d < WAYIN.out - 1) {
        if (q.out < 8.6) v[1] = min(v[1], q.y - 2.4);
        else if (q.out < DIAG - 0.5) v[1] = min(v[1], q.y - 2.4 + (2.4 * DIAG) / (DIAG - q.out + 0.3));
      }
      cache.set(k, v);
    }
    return v;
  };
  const height = (i, j) => {
    // on the border of a cut square the ground follows the big square next to it, so no gap opens
    const ci = i / CUT,
      cj = j / CUT,
      fi = ((i % CUT) + CUT) % CUT,
      fj = ((j % CUT) + CUT) % CUT;
    if (!fi && !fj) return at(i, j)[1];
    if (!fi && (!isFine(ci - 1, floor(cj)) || !isFine(ci, floor(cj)))) return mix(at(i, j - fj)[1], at(i, j - fj + CUT)[1], fj / CUT);
    if (!fj && (!isFine(floor(ci), cj - 1) || !isFine(floor(ci), cj))) return mix(at(i - fi, j)[1], at(i - fi + CUT, j)[1], fi / CUT);
    return at(i, j)[1];
  };
  const ports = tubes
      .flatMap(([p, q]) => [p, q])
      .filter(s => s > 0 && s < L)
      .map(s => path.at(s))
      .concat(WAYIN.path.at(LEAD + WAYIN.out)),
    sheets = new Map(),
    T = 9; // squares to a side of one mesh
  let n = 0;
  for (const [i0, j0] of list.values()) {
    const k = `${floor(i0 / T)},${floor(j0 / T)}`;
    if (!sheets.has(k)) sheets.set(k, Object.assign(new Sheet(), { seen: new Map() }));
    const S = sheets.get(k),
      cut = isFine(i0, j0),
      e = cut ? 1 : CUT,
      put = (i, j) => {
        const q = (i + 2048) * 8192 + j + 4096;
        if (S.seen.has(q)) return S.seen.get(q);
        const v = at(i, j),
          h = height(i, j),
          nx = (at(i - e, j)[1] - at(i + e, j)[1]) / ((2 * e * BIG) / CUT),
          nz = (at(i, j - e)[1] - at(i, j + e)[1]) / ((2 * e * BIG) / CUT),
          l = hypot(nx, 1, nz),
          o = S.vert([v[0], h, v[2]], [nx / l, 1 / l, nz / l], [0, 0], [0, 0, v[5] > 10480 ? 1 : 0, v[3]]);
        S.seen.set(q, o);
        return o;
      };
    for (let j = j0 * CUT; j < (j0 + 1) * CUT; j += e)
      for (let i = i0 * CUT; i < (i0 + 1) * CUT; i += e) {
        if (cut) {
          // the mouths of the tunnels stay open
          const x = ((i + 0.5) * BIG) / CUT,
            z = ((j + 0.5) * BIG) / CUT;
          let open = false;
          for (const p of ports) {
            const along = (x - p.x) * sin(p.a) - (z - p.z) * cos(p.a),
              lat = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a);
            if (abs(lat) < 13.5 && abs(along) < 11) open = true;
          }
          if (open) continue;
        }
        const p = put(i, j),
          q = put(i + e, j),
          r = put(i + e, j + e),
          t = put(i, j + e);
        S.i.push(p, r, q, p, t, r);
      }
    n += cut ? 6 : 1;
    if (n > 26) {
      n = 0;
      yield;
    }
  }
  for (const S of sheets.values())
    if (S.i.length) {
      add(S.mesh(mat), 0);
      yield;
    }
}
/** Between these two the kerb of the lake road stops: js/districts/kurokami-way.js goes on with it round the corners */
export const MOUTH = [5015.2, 5062.4];
/** The edge of the road from a to b, as exact as the road itself: a stone wall under a hill, else a low kerb, and the ground
 *  behind it */
export function* verge(add, a, b) {
  const mat = landMaterial();
  for (const side of [-1, 1])
    for (let s0 = a; s0 < b; s0 += 160) {
      const S = new Sheet(),
        s1 = min(b, s0 + 160),
        n = Math.ceil((s1 - s0) / 3.2);
      let was = null;
      for (let q = 0; q <= n; q++) {
        const s = s0 + ((s1 - s0) * q) / n;
        if (
          inAir(s, 1) ||
          s < TUN + 0.5 ||
          s > L - TUN - 0.5 ||
          TUBES.some(([p, r]) => s > p + 1 && s < r - 1) ||
          (side === WAYIN.side && s > MOUTH[0] + 0.1 && s < MOUTH[1] - 0.1)
        ) {
          was = null;
          continue;
        }
        const p = path.at(s),
          w = half(s, side),
          h = wall(s, side),
          k = path.curve(s) * side,
          most = k > 0.004 ? 1 / k - 2 : 1e9,
          ox = cos(p.a) * side,
          oz = sin(p.a) * side,
          stone = h > 0.8 ? 1 : 2,
          row = [],
          [pk] = pad(s, side),
          put = (x, up, kind, nout, nup, tall = 0) => {
            const e = min(x, most),
              v = [p.x + ox * e, p.y + up, p.z + oz * e];
            if (x > w + 1.2) v[1] = land(v[0], v[2])[0];
            const l = hypot(nout, nup);
            row.push(
              S.vert(v, [(ox * nout) / l, nup / l, (oz * nout) / l], kind === 1 ? [s, up] : [0, 0], [kind, tall, s > 10480 ? 1 : 0, p.y]),
            );
          };
        const lean = 0.05 + 0.08 * h,
          tall = pk > 0.6 ? 0.03 : h; // no kerb where one may pull in
        put(w + 0.02, -0.3, stone, -1, 0.08, h);
        put(w + 0.02 + lean, tall, stone, -1, 0.08, h);
        put(w + 0.02 + lean, tall, 2, 0, 1);
        put(w + 0.34 + lean, tall - 0.01, 2, 0, 1);
        const soilKind = pk > 0.5 || dry(s, 0) > 0.5 ? 3 : 0,
          dn = h > 0.8 ? -0.45 : 0.35;
        put(w + 0.36 + lean, tall - 0.03, soilKind, dn, 1);
        for (const e of [1.6, 3, 5, 7.5, 10.5]) {
          const x = min(w + e, most),
            g = c => land(p.x + ox * c, p.z + oz * c)[0];
          put(w + e, 0, soilKind, clamp((g(x - 0.7) - g(x + 0.7)) / 1.4, -2, 2), 1);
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
        if (q % 14 === 13) yield;
      }
      if (S.i.length) add(S.mesh(mat), (s0 + s1) / 2);
      yield;
    }
}
let art = null;
/** The painted plants, on the card only while the valley stands: call before `plant`, give the texture to the world's `owns` */
export function plantArt() {
  leafMaterial().uniforms.uMap.value = art = paintPlants();
  return art;
}
/** Woods on every slope, grass and ferns at the edge of the road. free(x, z, y, d, s, side): may a tree stand there? */
export function* plant(add, a, b, seed, free) {
  const mat = leafMaterial(),
    tree = plantGeometry(3),
    low = plantGeometry(2),
    r = rng(seed),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    A = new THREE.Vector3(),
    B = new THREE.Vector3();
  let work = 0;
  for (let s0 = a; s0 < b; s0 += 200) {
    const lots = [
        { m: [], a: [] },
        { m: [], a: [] },
      ],
      put = (kind, x, y, z, w, h, ref) => {
        const l = lots[kind < 4 ? 0 : 1];
        M.compose(A.set(x, y, z), Q.setFromAxisAngle(UP, r() * 3.14), B.set(w, h, w));
        l.m.push(...M.elements);
        l.a.push(kind, r(), ref, 0);
      };
    for (const side of [-1, 1])
      for (let s = s0; s < min(b, s0 + 200); s += 5.2) {
        for (const [from, to, chance, far] of [
          [2.2, 9, 0.8, 1],
          [9, 19, 0.85, 1],
          [19, 36, 0.8, 1.05],
          [36, 64, 0.72, 1.15],
          [64, 120, 0.6, 1.3],
          [120, 240, 0.5, 1.6],
        ]) {
          if (r() > chance) continue;
          const d = from + r() * (to - from),
            q = s + r() * 5,
            k = path.curve(q) * side;
          if (k > 0.002 && d + 4 > 0.9 / k) continue;
          const p = path.pos(q, side * (half(q, side) + d)),
            [y, ref, dn] = land(p.x, p.z);
          if (dn < half(q, side) + 2 || (dn < d - 6 && d > 30 && dn < d * 0.8)) continue; // nearer to another part of the road: that one plants it
          if (!free(p.x, p.z, y, d, q, side)) continue;
          const grove = noise(p.x / 47 + 9, p.z / 47),
            bamboo = grove > 0.72 && d < 50,
            leaf = !bamboo && noise(p.x / 30, p.z / 30 + 50) > 0.62,
            big = 0.75 + r() * 0.5;
          if (bamboo) put(2, p.x, y - 0.4, p.z, 5.5 * big, 10.5 * big, ref);
          else if (leaf) put(3, p.x, y - 0.4, p.z, 7.5 * big * far, 8.5 * big * far, ref);
          else put(r() < 0.5 ? 0 : 1, p.x, y - 0.6, p.z, 6.6 * big * far, (14 + 7 * r()) * big * far, ref);
        }
        // the edge of the road
        for (let i = 0; i < 2; i++) {
          if (
            inAir(s, 3) ||
            r() < 0.3 ||
            pad(s, side)[0] > 0.3 ||
            TUBES.some(([p, q]) => s > p - 2 && s < q + 2) ||
            s < TUN + 4 ||
            s > L - TUN - 4
          )
            continue;
          const tall = wall(s, side) > 0.8,
            e = (tall ? 0.8 : 0.9) + r() * 2.6,
            q = s + r() * 5,
            w = half(q, side) + e;
          if (path.curve(q) * side * w > 0.75) continue;
          const p = path.pos(q, side * w),
            [y, ref] = land(p.x, p.z),
            grass = noise(q / 19, side * 7) > (tall ? 0.55 : 0.3);
          if (!free(p.x, p.z, y, 0.5, q, side)) continue;
          put(grass ? 4 : 5, p.x, y - 0.12, p.z, grass ? 1.3 : 1.6, grass ? 0.7 + r() * 0.7 : 0.5 + r() * 0.5, ref);
        }
        if (++work % 7 === 0) yield;
      }
    for (const [i, { m, a: at }] of lots.entries()) {
      if (!at.length) continue;
      const g = (i ? low : tree).clone(),
        o = new THREE.InstancedMesh(g, mat, at.length / 4);
      o.instanceMatrix.array.set(m);
      g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
      o.computeBoundingSphere();
      if (i) o.layers.set(1); // too small to matter in the reflections on the cars
      add(o, s0 + 100, i ? 240 : 0);
      yield;
    }
  }
  tree.dispose();
  low.dispose();
}
/** The lake, the fields and the river */
export function lakeSheet() {
  const g = new THREE.PlaneGeometry(1690, 2270);
  g.rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, water('lake'));
  o.position.set(3405 + ZERO[0], LAKE, 1140 + ZERO[1]);
  return o;
}
export function paddySheet() {
  // both sides of the road through the fields, out to where the hills begin
  const P = [],
    T = [],
    I = [];
  let n = 0;
  for (let s = 10520; s <= L - TUN - 30; s += 40) {
    for (const lat of [-520, -260, -9, 9, 260, 520]) {
      const p = path.pos(s, lat);
      P.push(p.x, PADDY, p.z);
      T.push(lat, s);
    }
    if (n)
      for (const c of [0, 1, 2, 3, 4]) {
        const p = (n - 1) * 6 + c,
          q = p + 6;
        I.push(p, p + 1, q, p + 1, q + 1, q);
      }
    n++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return new THREE.Mesh(g, water('paddy'));
}
export function riverSheet() {
  const P = [],
    T = [],
    I = [];
  let n = 0;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [ax, az] = RIVER[i],
      [bx, bz] = RIVER[i + 1],
      l = RUN[i + 1] - RUN[i];
    for (let t = 0; t < l; t += 12) {
      const at = q => {
          // corners rounded: the middle of three places along it
          const f = v => {
            const u = clamp(v, 0, RUN[RUN.length - 1]);
            let k = 0;
            while (k < RUN.length - 2 && u > RUN[k + 1]) k++;
            const e = (u - RUN[k]) / (RUN[k + 1] - RUN[k]);
            return [mix(RIVER[k][0], RIVER[k + 1][0], e), mix(RIVER[k][1], RIVER[k + 1][1], e)];
          };
          const s = [f(q - 24), f(q), f(q + 24)];
          return [(s[0][0] + s[1][0] + s[2][0]) / 3, (s[0][1] + s[1][1] + s[2][1]) / 3];
        },
        q = RUN[i] + t,
        [x, z] = at(q),
        [x1, z1] = at(q + 4),
        e = hypot(x1 - x, z1 - z) || 1,
        rx = -(z1 - z) / e,
        rz = (x1 - x) / e;
      for (const w of [-13, -5, 5, 13]) {
        P.push(x + rx * w, riverY(q), z + rz * w);
        T.push(w, q);
      }
      if (n)
        for (let c = 0; c < 3; c++) {
          const p = (n - 1) * 4 + c,
            v = p + 4;
          I.push(p, v, p + 1, p + 1, v, v + 1);
        }
      n++;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  g.setIndex(I);
  g.computeBoundingSphere();
  const m = water('river');
  m.side = THREE.DoubleSide;
  return new THREE.Mesh(g, m);
}
