// The land of Mt Kurokami (js/kurokami.js): its slopes, the gully of the hot river, the woods that thin out with the height, the
// silver grass, and the snow at the top. The ground follows from the road, as in the Tama valley, whose materials it wears with
// two things added: dry grass and snow that lies there in every season. Everything is made in small steps, into lists that are
// kept and used again: what is thrown away while somebody drives makes long frames.
import { THREE, U, GLSL, clamp, rng } from '../kit.js';
import { TUN } from '../road.js';
import { path, half, nearest, PLACE, AT, drift } from '../kurokami.js';
import { SNOWSIDE } from '../skyline.js';
import { paintPlants, plantGeometry } from './passland.js';
import { landMaterial, leafMaterial, noise } from './tama-land.js';

const { abs, min, max, exp, hypot, floor, ceil, sin, cos, sqrt } = Math,
  L = path.len,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- how the land lies
/** [s, uphill towards +x, towards +z, how much it rises on both sides, how deep it falls] */
const LIE = [
  [0, 0, 0, 1, 40],
  [TUN + 40, 0, -0.1, 1, 40],
  [AT.gate + 100, 0, -0.3, 0.22, 40],
  [AT.gate + 270, 0, -0.35, 0.2, 40],
  [AT.cedars, 0, -0.85, 0, 60],
  [AT.steps, 0, -0.9, 0, 70],
  [AT.town - 60, 0, -0.75, 0, 44],
  [AT.bridge, 0, -0.75, 0, 40],
  [AT.bridge + 190, 0, -0.8, 0, 60],
  [AT.h1 - 60, 0.7, -0.4, 0, 80],
  [AT.h1 + 80, 0.85, -0.05, 0, 100],
  [AT.h6, 0.85, -0.05, 0, 100],
  [AT.view + 30, 0.2, -0.62, 0, 130],
  [AT.grass, 0.1, -0.5, 0, 150],
  [AT.snow, 0.1, -0.45, 0, 150],
  [AT.park, 0, -0.42, 0, 150],
  [AT.end - 34, 0, -0.42, 0, 130],
  [AT.end + 6, 0, -0.2, 1, 100],
  [L, 0, 0, 1, 40],
];
const now = [0, 0, 0, 0];
function row(s) {
  let i = 0;
  while (i < LIE.length - 2 && s > LIE[i + 1][0]) i++;
  const a = LIE[i],
    b = LIE[i + 1],
    t = step(a[0], b[0], s);
  for (let k = 0; k < 4; k++) now[k] = mix(a[k + 1], b[k + 1], t);
  return now;
}
/** 1 a hill rises on that side (-1 left, 1 right), 0 level ground, -1 it falls away */
export function lie(s, side) {
  const [x, z, both] = row(s),
    { a } = path.at(s);
  return clamp(side * (cos(a) * x + sin(a) * z) * (1 - both) + both, -1, 1);
}
/** Level ground beside the road for something to stand on: [s, side, half its length, how deep] */
export const PADS = [
  [PLACE.gate, -1, 26, 9],
  [PLACE.gate, 1, 26, 9],
  [PLACE.spring, -1, 9, 7],
  [PLACE.steps, -1, 5, 4],
  [(PLACE.town[0] + PLACE.bridge[0]) / 2, -1, (PLACE.bridge[0] - PLACE.town[0]) / 2 - 24, 17],
  [(PLACE.town[0] + PLACE.bridge[0]) / 2, 1, (PLACE.bridge[0] - PLACE.town[0]) / 2 - 24, 15],
  [(PLACE.bridge[1] + PLACE.town[1]) / 2 + 6, -1, 34, 15],
  [PLACE.chains, -1, 22, 6],
  [PLACE.view, 1, 34, 7],
  [PLACE.station, -1, 16, 20],
  [PLACE.park, 1, 44, 24],
  [PLACE.park - 6, -1, 9, 12],
];
let deep = 0; // how deep the pad that `pad` found last is
/** How much of a pad there is at s, 0 to 1 */
export function pad(s, side) {
  let k = 0;
  deep = 0;
  for (const p of PADS)
    if (p[1] === side) {
      const q = 1 - step(p[2], p[2] + 9, abs(s - p[0]));
      if (q > k) ((k = q), (deep = p[3]));
    }
  return k;
}
/** Where the road runs clear of the ground: over the hot river */
export const inAir = (s, m = 0) => s > PLACE.bridge[0] - m && s < PLACE.bridge[1] + m;
/** How high the wall at the edge of the road stands */
export function wall(s, side) {
  if (s < TUN + 6 || s > L - TUN - 6) return 0.13;
  const r = lie(s, side);
  const open = side === SNOWSIDE.side ? step(24, 46, abs(s - PLACE.coast)) : 1; // low towards the mouth of the road to the coast
  return 0.13 + 0.11 * step(0.12, 0.3, abs(r)) + 1.9 * open * step(0.42, 0.75, r) * (1 - pad(s, side)) * (0.84 + 0.16 * sin(s / 21));
}

// ---------------------------------------------------------------- the hot river
const MID = path.at((PLACE.bridge[0] + PLACE.bridge[1]) / 2),
  DOWN = [cos(MID.a), sin(MID.a)]; // it comes from the hill on the left and falls away to the right
/** Its bed t metres down from the bridge */
export const riverY = t => MID.y - 11.5 - (t > 0 ? 0.16 * t : 0.3 * t);
/** [metres to its middle, metres down along it] as numbers of a kept list */
const flow = [0, 0];
export function toRiver(x, z) {
  const dx = x - MID.x,
    dz = z - MID.z,
    t = dx * DOWN[0] + dz * DOWN[1];
  flow[0] = abs(dx * DOWN[1] - dz * DOWN[0] - 7 * sin(t / 26) * step(12, 40, abs(t)));
  flow[1] = t;
  return flow;
}
/** A place t metres down the river, w to its left or right */
export function onRiver(t, w, up = 0, out = new THREE.Vector3()) {
  const e = 7 * sin(t / 26) * step(12, 40, abs(t)) + w;
  return out.set(MID.x + DOWN[0] * t + DOWN[1] * e, riverY(t) + up, MID.z + DOWN[1] * t - DOWN[0] * e);
}

// ---------------------------------------------------------------- the road to the coast
/** Between these two the kerb of the skyline stops: js/districts/skyline.js goes on with it round the corners */
export const MOUTH = [PLACE.coast - 19.6, PLACE.coast + 18.8]; // (rows of `verge`)
const way = { y: 0, out: 0, d: 0 };
/** The side road in its cutting (js/skyline.js): its height at a place, how far that is outside its edge, and how far out, or null */
export function onWay(x, z) {
  const [d, l] = SNOWSIDE.across(x, z);
  if (d < 5 || d > SNOWSIDE.out + 60 || abs(l) > 70) return null;
  way.y = SNOWSIDE.place(min(d, SNOWSIDE.out + 30), clamp(l, -24, 24), 0, spare).y;
  way.out = max(0, abs(l) - SNOWSIDE.reach(clamp(d, 9, SNOWSIDE.out), l < 0 ? -1 : 1));
  way.d = d;
  return way;
}
const spare = new THREE.Vector3(),
  isWay = s => abs(s - PLACE.coast) < 190;

// ---------------------------------------------------------------- the ground
/** What the ground does d metres outside the edge of the road, against the road's height */
function lies(d, r, bed) {
  const up = max(0, r),
    down = max(0, -r);
  let h = 1.9 * step(0.4, 0.72, r) * step(-0.2, 0.4, d) + 95 * (1 - exp((-d * 0.55 * up) / 95));
  if (down) h -= bed * (1 - exp((-d * 0.75 * down) / bed));
  return h;
}
const EVERY = 12,
  FIELDS = 9, // x z y half cos sin left right bed
  FROM = TUN - 30,
  COUNT = floor((L - TUN + 30 - FROM) / EVERY) + 1;
let SAMPLE = null;
function samples() {
  if (SAMPLE) return SAMPLE;
  SAMPLE = new Float32Array(COUNT * FIELDS);
  for (let i = 0; i < COUNT; i++) {
    const s = FROM + i * EVERY,
      p = path.at(s),
      o = i * FIELDS;
    SAMPLE[o] = p.x;
    SAMPLE[o + 1] = p.z;
    SAMPLE[o + 2] = p.y;
    SAMPLE[o + 3] = half(s);
    SAMPLE[o + 4] = cos(p.a);
    SAMPLE[o + 5] = sin(p.a);
    SAMPLE[o + 6] = lie(s, -1);
    SAMPLE[o + 7] = lie(s, 1);
    SAMPLE[o + 8] = row(s)[3];
  }
  return SAMPLE;
}
const REACH = 640, // further than the land goes, so that its rim is a hill too
  CELL = 80,
  lists = new Map(),
  found = new Uint16Array(COUNT);
/** The samples near a place, as their numbers. The road does not change, so the lists stay */
function near(x, z) {
  const i = floor(x / CELL),
    j = floor(z / CELL),
    k = i * 4096 + j;
  let l = lists.get(k);
  if (!l) {
    const S = samples(),
      cx = (i + 0.5) * CELL,
      cz = (j + 0.5) * CELL;
    let n = 0,
      close = 1e9;
    for (let q = 0; q < COUNT; q++) close = min(close, (S[q * FIELDS] - cx) ** 2 + (S[q * FIELDS + 1] - cz) ** 2);
    const each = close > 200 ** 2 ? 4 : 1; // far out every fourth will do
    for (let q = 0; q < COUNT; q += each) if ((S[q * FIELDS] - cx) ** 2 + (S[q * FIELDS + 1] - cz) ** 2 < (REACH + 60) ** 2) found[n++] = q;
    lists.set(k, (l = found.slice(0, n)));
  }
  return l;
}
const spot = { h: 0, y: 0, d: 0, s: 0 },
  OVER = [
    [-1e4, TUN],
    [L - TUN, 1e6],
  ];
/** The ground at a place in the world: h its height, y the road's beside it, d metres to its middle, s where. One object, used again */
export function land(x, z) {
  const S = samples();
  let sum = 0,
    hs = 0,
    ys = 0,
    dn = 1e9,
    sn = 0;
  for (const q of near(x, z)) {
    const o = q * FIELDS,
      dx = x - S[o],
      dz = z - S[o + 1],
      e = dx * dx + dz * dz;
    if (e > REACH * REACH) continue;
    const d = sqrt(e),
      fade = 1 - e / (REACH * REACH), // none comes in with a jump
      k = (fade * fade) / ((e + 40) * (e + 40)),
      side = dx * S[o + 4] + dz * S[o + 5],
      t = clamp(side / (d + 0.01) + 0.5, 0, 1),
      out = max(0, d - S[o + 3]);
    if (d < dn) ((dn = d), (sn = FROM + q * EVERY));
    sum += k;
    ys += k * S[o + 2];
    hs += k * (S[o + 2] + (t < 1 ? lies(out, S[o + 6], S[o + 8]) * (1 - t) : 0) + (t > 0 ? lies(out, S[o + 7], S[o + 8]) * t : 0));
  }
  if (!sum) return ((spot.h = 60), (spot.y = 0), (spot.d = 1e3), (spot.s = 0), spot);
  let h = hs / sum,
    y = ys / sum;
  const n = dn < 34 ? nearest(x, z) : null;
  if (n && !inAir(n.s, -1)) {
    const p = path.at(n.s),
      side = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a) < 0 ? -1 : 1,
      d = max(0, n.d - half(n.s, side)),
      tall = wall(n.s, side),
      k = pad(n.s, side),
      out = deep,
      t = step(7, 24, d);
    let g = p.y + mix(-0.1 - d * 0.3 - d * d * 0.012, tall + d * 0.5, step(0.3, 1.4, tall));
    if (k) g = mix(g, p.y - 0.06 + max(0, d - out) * (lie(n.s, side) > 0 ? 0.8 : -0.8), k);
    h = mix(g, h, k ? step(out + 2, out + 26, d) : t);
    y = mix(p.y, y, t);
    ((dn = n.d), (sn = n.s));
    for (const [a, b] of OVER) {
      const roof = min(n.s - a, b - n.s);
      if (roof > 1) h = max(h, p.y + 9.4 + min(14, roof * 0.35) - max(0, d - 12) * 0.1);
    }
  }
  h += step(9, 46, dn) * ((noise(x / 41, z / 41) - 0.5) * 11 + (noise(x / 14, z / 14) - 0.5) * 2.6);
  const q = dn > 5 && isWay(sn) ? onWay(x, z) : null;
  if (q) {
    if (q.d < SNOWSIDE.out) {
      if (dn > 12) h = min(h, q.y - 0.08 + q.out * 0.06 + max(0, q.out - 3) * 0.72);
    } else {
      // over the tunnel's mouth it goes on as a slope, no steeper than the cutting's
      h = min(h, q.y + 11.8 + max(0, q.d - SNOWSIDE.out - 24) * 0.7 + max(0, q.out - 19) * 0.72);
      h = max(h, q.y + 9.6 + min(12, (q.d - SNOWSIDE.out) * 0.4) - max(0, q.out - 8) * 0.35);
    }
  }
  const [w, t] = toRiver(x, z);
  if (w < 90 && t > -170 && t < 330) h = min(h, riverY(t) - 0.8 + max(0, w - 6) * 0.72 + step(-120, -170, t) * 60);
  ((spot.h = h), (spot.y = y), (spot.d = dn), (spot.s = sn));
  return spot;
}
const WHITE = path.y(PLACE.white),
  HAY = [path.y(AT.h4), path.y(AT.view + 60)];
/** How much snow lies at a height, 0 to 1: far slopes show the player where it begins */
export const snowAt = (h, x, z) => step(WHITE - 40, WHITE + 4, h + (noise(x / 23 + 5, z / 23) - 0.5) * 22);
/** And how much of the ground is dry grass rather than the floor of a wood */
export const hayAt = h => step(HAY[0], HAY[1], h);

// ---------------------------------------------------------------- what it is made of: the valley's materials, with snow and hay
const swap = (text, a, b) => {
  if (!text.includes(a)) throw new Error(`Kurokami: the valley's shader no longer has "${a.slice(0, 40)}"`);
  return text.replace(a, b);
};
let soil = null,
  leaves = null;
/** more: [kind, dry grass, snow, height of the road beside it] */
export function groundMaterial() {
  if (soil) return soil;
  const from = landMaterial();
  let f = from.fragmentShader;
  f = swap(
    f,
    'alb*=.7+.6*n2; N=',
    'vec3 hay=mix(vec3(.105,.085,.045),vec3(.16,.13,.075),smoothstep(.3,.75,n2*.6+n1*.4)); hay*=.7+.5*step(.5,h21(floor(vec2(g.x*9.,g.y*3.5)))); alb=mix(alb,hay,vM.y*(.75+.25*n1)); alb*=.7+.6*n2; N=',
  );
  f = swap(
    f,
    'vec3 s,l=mix(uAmb[1]',
    'float own=smoothstep(.0,.34,vM.z*1.45-.55*(n1*.55+n2*.45)-.12)*smoothstep(.32,.7,N.y)*step(.004,vM.z); alb=mix(alb,vec3(.33,.38,.54)*(.86+.2*n2),own); snow=max(snow,own); vec3 s,l=mix(uAmb[1]',
  );
  return (soil = Object.assign(new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: from.vertexShader, fragmentShader: f }), {
    userData: { kept: true },
  }));
}
/** inst: [plant, shade, height of the road beside it, snow]. The silver grass bows in the wind, in waves that cross the slope */
export function plantMaterial() {
  if (leaves) return leaves;
  const from = leafMaterial(),
    v = swap(
      from.vertexShader,
      'vR=vec3(w.x-o.x',
      'if(inst.x>3.5&&inst.x<4.5){ float gust=sin(uTime*1.7-o.x*.11-o.z*.07)*.5+.5; w.x+=h*(.16+.34*gust*gust+.05*sin(uTime*7.+inst.y*40.)); w.y-=h*.12*gust; } vR=vec3(w.x-o.x',
    ),
    f = swap(
      swap(
        from.fragmentShader,
        'vec3 alb=a*(.25',
        'if(k>3.5&&k<4.5) a=mix(vec3(.15,.13,.07),vec3(.78,.67,.47),smoothstep(.35,.85,v*.75+vH*.4)); float own=smoothstep(.22,.55,v+.3*vH-.1+.2*(vnoise(vUv*vec2(70.,48.))-.5))*vI.w; a=mix(a,vec3(.27,.32,.48),own); frost+=vec3(.012,.018,.046)*own; vec3 alb=a*(.25',
      ),
      'float deep=k<3.5?',
      'if(k>3.5&&k<4.5) alb*=1.35; float deep=k<3.5?', // the plumes catch what light there is
    );
  return (leaves = Object.assign(
    new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uMap: { value: null } }, vertexShader: v, fragmentShader: f }),
    { userData: { kept: true } },
  ));
}
/** The painted plants, on the card only while the mountain stands */
export const plantArt = () => (plantMaterial().uniforms.uMap.value = paintPlants());

// ---------------------------------------------------------------- flakes in the air, and steam
const FLAKES = 700;
let flakeMat = null;
/** A little snow on the wind round the camera, one mesh. amount 0 to 1 in uMuch */
export function flakes() {
  flakeMat ||= Object.assign(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...U, uMuch: { value: 0 } },
      vertexShader: `attribute vec3 seat; uniform float uTime,uMuch,uTun; varying float vA; void main(){ vec3 box=vec3(34.,16.,34.); vec3 p=seat*box+vec3(uTime*4.6,-uTime*1.25,uTime*2.1)+vec3(sin(uTime*1.3+seat.x*50.),0.,cos(uTime*1.1+seat.z*50.))*.5; p=mod(p-cameraPosition,box)-box*.5; float d=length(p); vA=step(seat.y*.98+.01,uMuch)*(1.-uTun)*smoothstep(.9,2.4,d)*smoothstep(17.,9.,d); vec4 q=viewMatrix*vec4(p+cameraPosition,1.); q.xy+=position.xy*(.011+.013*seat.x); gl_Position=projectionMatrix*q; if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `precision highp float; uniform vec3 uAmb[2]; varying float vA; void main(){ gl_FragColor=vec4(vec3(.34,.38,.5)+uAmb[0]*.6,vA*.62); }`,
    }),
    { userData: { kept: true } },
  );
  const g = new THREE.InstancedBufferGeometry(),
    seat = new Float32Array(FLAKES * 3),
    r = rng(77);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < seat.length; i++) seat[i] = r();
  g.setAttribute('seat', new THREE.InstancedBufferAttribute(seat, 3));
  g.instanceCount = FLAKES;
  const o = new THREE.Mesh(g, flakeMat);
  o.frustumCulled = false;
  o.renderOrder = 12;
  o.layers.set(1);
  return o;
}
let steamMat = null;
/** Steam over the town: list of [x, y, z, width, height, how thick, colour as linear rgb]. Soft cards that turn to the camera */
export function steam(list) {
  steamMat ||= Object.assign(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...U },
      vertexShader: `attribute vec4 seat; attribute vec2 size; attribute vec4 tint; varying vec2 vQ; varying vec4 vT; varying float vS,vD; void main(){ vec3 to=cameraPosition-seat.xyz; vec2 f=normalize(to.xz+1e-4); vec3 p=seat.xyz+vec3(f.y,0.,-f.x)*position.x*size.x+vec3(0.,(position.y+.5)*size.y,0.); vQ=position.xy; vT=tint; vS=seat.w; vD=length(to); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `precision highp float; varying vec2 vQ; varying vec4 vT; varying float vS,vD; ${GLSL} void main(){ float up=vQ.y+.5; vec2 q=vec2(vQ.x*(2.6-1.1*up)-uTime*.05-up*.7,up*2.3-uTime*.34)+vS*17.; float n=vnoise(q*1.6)*.55+vnoise(q*3.7+4.)*.3+vnoise(q*8.1)*.15; float body=smoothstep(.5,.12,abs(vQ.x)*(1.35-.45*up))*smoothstep(0.,.16,up)*smoothstep(1.,.45,up); float a=smoothstep(.27,.66,n)*body*vT.a*smoothstep(3.,12.,vD); if(a<.004) discard; gl_FragColor=vec4(vT.rgb*(1.15-.75*up)+uAmb[0]*.5,a); }`,
    }),
    { userData: { kept: true } },
  );
  const g = new THREE.InstancedBufferGeometry(),
    n = list.length,
    seat = new Float32Array(n * 4),
    size = new Float32Array(n * 2),
    tint = new Float32Array(n * 4),
    ball = new THREE.Sphere(),
    p = new THREE.Vector3();
  list.forEach(([x, y, z, w, h, a, c], i) => {
    seat.set([x, y, z, (i * 0.618) % 1], i * 4);
    size.set([w, h], i * 2);
    tint.set([c[0], c[1], c[2], a], i * 4);
    i ? ball.expandByPoint(p.set(x, y, z)) : ball.set(p.set(x, y, z), 0.1);
  });
  ball.radius += 16;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seat', new THREE.InstancedBufferAttribute(seat, 4));
  g.setAttribute('size', new THREE.InstancedBufferAttribute(size, 2));
  g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 4));
  g.instanceCount = n;
  g.boundingSphere = ball;
  const o = new THREE.Mesh(g, steamMat);
  o.renderOrder = 11;
  o.layers.set(1);
  return o;
}

// ---------------------------------------------------------------- lists that are used again
/** Collects a mesh of the ground without throwing lists away: it keeps its own and copies out what is needed */
class Bag {
  constructor() {
    this.V = new Float32Array(12 * 4096);
    this.I = new Uint32Array(3 * 8192);
    this.n = this.t = 0;
  }
  vert(x, y, z, nx, ny, nz, u, v, kind, hay, snow, ref) {
    if ((this.n + 1) * 12 > this.V.length) {
      const a = new Float32Array(this.V.length * 2);
      a.set(this.V);
      this.V = a;
    }
    const { V } = this,
      o = this.n * 12;
    ((V[o] = x), (V[o + 1] = y), (V[o + 2] = z), (V[o + 3] = nx), (V[o + 4] = ny), (V[o + 5] = nz));
    ((V[o + 6] = u), (V[o + 7] = v), (V[o + 8] = kind), (V[o + 9] = hay), (V[o + 10] = snow), (V[o + 11] = ref));
    return this.n++;
  }
  tri(a, b, c) {
    if (this.t + 3 > this.I.length) {
      const q = new Uint32Array(this.I.length * 2);
      q.set(this.I);
      this.I = q;
    }
    ((this.I[this.t++] = a), (this.I[this.t++] = b), (this.I[this.t++] = c));
  }
  /** The mesh, and the bag is empty again */
  mesh(mat) {
    const g = new THREE.BufferGeometry(),
      { n, V } = this,
      part = (from, k) => {
        const a = new Float32Array(n * k);
        for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) a[i * k + c] = V[i * 12 + from + c];
        return new THREE.BufferAttribute(a, k);
      };
    g.setAttribute('position', part(0, 3));
    g.setAttribute('normal', part(3, 3));
    g.setAttribute('uv', part(6, 2));
    g.setAttribute('more', part(8, 4));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.I.subarray(0, this.t)) : this.I.slice(0, this.t), 1));
    g.computeBoundingSphere();
    this.n = this.t = 0;
    return new THREE.Mesh(g, mat);
  }
}
const bag = new Bag(),
  strip = new Bag();

// ---------------------------------------------------------------- the ground in squares
const BIG = 40, // squares of the far ground, and into how many each is cut beside the road
  CUT = 4,
  SMALL = BIG / CUT,
  DIAG = SMALL * 1.42,
  AROUND = 500, // metres of land to either side
  box = [1e9, 1e9, -1e9, -1e9];
for (let s = 0; s <= L; s += 20) {
  const p = path.at(s);
  ((box[0] = min(box[0], p.x)), (box[1] = min(box[1], p.z)), (box[2] = max(box[2], p.x)), (box[3] = max(box[3], p.z)));
}
const I0 = floor((box[0] - AROUND) / BIG) - 1,
  J0 = floor((box[1] - AROUND) / BIG) - 1,
  NI = ceil((box[2] + AROUND) / BIG) + 2 - I0,
  NJ = ceil((box[3] + AROUND) / BIG) + 2 - J0,
  CI = NI * CUT + 1,
  CJ = NJ * CUT + 1;
let grid = null, // corners: height, height of the road beside it (kept from visit to visit: the mountain does not change)
  fine = null, // squares: 0 not looked at, 1 cut, 2 whole
  owner = null; // which part has laid a square this time
export function freshGround() {
  owner ||= new Uint8Array(NI * NJ);
  owner.fill(0);
}
/** The ground beside the road from a to b. add(mesh, s) */
export function* ground(add, a, b, free) {
  const mat = groundMaterial();
  if (!grid) {
    grid = new Float32Array(CI * CJ * 2).fill(NaN);
    fine = new Uint8Array(NI * NJ);
    yield;
  }
  const list = [];
  for (let s = max(a, TUN - 20); s < min(b, L - TUN + 20); s += 20) {
    const p = path.at(s),
      I = floor(p.x / BIG) - I0,
      J = floor(p.z / BIG) - J0;
    for (let i = max(0, I - 12); i <= min(NI - 1, I + 12); i++)
      for (let j = max(0, J - 12); j <= min(NJ - 1, J + 12); j++) {
        if (owner[i * NJ + j] || hypot((I0 + i + 0.5) * BIG - p.x, (J0 + j + 0.5) * BIG - p.z) > AROUND) continue;
        owner[i * NJ + j] = 1;
        list.push(i * NJ + j);
      }
  }
  yield;
  const cutUp = (i, j) => {
    if (i < 0 || j < 0 || i >= NI || j >= NJ) return false;
    const k = i * NJ + j;
    if (!fine[k]) {
      const x = (I0 + i + 0.5) * BIG,
        z = (J0 + j + 0.5) * BIG,
        r = (BIG * 0.7 + 30) ** 2,
        S = samples();
      fine[k] = 2;
      const [d, l] = SNOWSIDE.across(x, z);
      if (d > 0 && d < SNOWSIDE.out + 50 && abs(l) < 60) fine[k] = 1;
      for (const q of near(x, z)) if ((S[q * FIELDS] - x) ** 2 + (S[q * FIELDS + 1] - z) ** 2 < r) fine[k] = 1;
    }
    return fine[k] === 1;
  };
  const corner = (i, j) => {
    const k = (i * CJ + j) * 2;
    if (grid[k] === grid[k]) return grid[k];
    const x = I0 * BIG + i * SMALL,
      z = J0 * BIG + j * SMALL,
      { h, y, d, s } = land(x, z);
    let v = h;
    if (d < 40 && !inAir(s, 1) && s > TUN - 1 && s < L - TUN + 1) {
      // under the road and its verge the ground stays out of the way
      const p = path.at(s),
        side = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a) < 0 ? -1 : 1,
        out = d - half(s, side),
        steep = max(wall(s - 14, side), wall(s, side), wall(s + 14, side)) > 0.35 || (pad(s, side) > 0 && lie(s, side) > 0.2);
      if (out < (steep ? 8.6 : 3.2)) v = min(h, p.y - 2.4);
      else if (steep && out < DIAG - 0.5) v = min(h, p.y - 2.4 + (2.4 * DIAG) / (DIAG - out + 0.3));
      else if (out < 8.6) v = h - 0.35;
    }
    // and under the road to the coast
    const q = isWay(s) ? onWay(x, z) : null;
    if (q && q.d > 7 && q.d < SNOWSIDE.out - 1) {
      if (q.out < 8.6) v = min(v, q.y - 2.4);
      else if (q.out < DIAG - 0.5) v = min(v, q.y - 2.4 + (2.4 * DIAG) / (DIAG - q.out + 0.3));
    }
    grid[k + 1] = y;
    return (grid[k] = v);
  };
  const height = (i, j) => {
    // on the border of a cut square the ground follows the big square next to it, so no gap opens
    const ci = floor(i / CUT),
      cj = floor(j / CUT),
      fi = i - ci * CUT,
      fj = j - cj * CUT;
    if (!fi && !fj) return corner(i, j);
    if (!fi && (!cutUp(ci - 1, cj) || !cutUp(ci, cj))) return mix(corner(i, j - fj), corner(i, j - fj + CUT), fj / CUT);
    if (!fj && (!cutUp(ci, cj - 1) || !cutUp(ci, cj))) return mix(corner(i - fi, j), corner(i - fi + CUT, j), fi / CUT);
    return corner(i, j);
  };
  const T = 9, // squares to a side of one mesh
    ports = [path.at(TUN), path.at(L - TUN), SNOWSIDE.path.at(TUN)],
    seen = new Map();
  const put = (i, j, e) => {
    const q = i * CJ + j;
    let o = seen.get(q);
    if (o !== undefined) return o;
    const h = height(i, j),
      at = (u, w) => corner(clamp(u, 0, CI - 1), clamp(w, 0, CJ - 1)),
      nx = (at(i - e, j) - at(i + e, j)) / (2 * e * SMALL),
      nz = (at(i, j - e) - at(i, j + e)) / (2 * e * SMALL),
      l = hypot(nx, 1, nz),
      x = I0 * BIG + i * SMALL,
      z = J0 * BIG + j * SMALL;
    corner(i, j);
    o = bag.vert(x, h, z, nx / l, 1 / l, nz / l, 0, 0, 0, hayAt(h), snowAt(h, x, z), grid[(i * CJ + j) * 2 + 1]);
    seen.set(q, o);
    return o;
  };
  const block = k => floor(floor(k / NJ) / T) * 4096 + floor((k % NJ) / T);
  list.sort((p, q) => block(p) - block(q));
  let work = 0;
  for (let n = 0; n < list.length; n++) {
    const i0 = floor(list[n] / NJ),
      j0 = list[n] % NJ,
      cut = cutUp(i0, j0),
      e = cut ? 1 : CUT;
    for (let j = j0 * CUT; j < (j0 + 1) * CUT; j += e)
      for (let i = i0 * CUT; i < (i0 + 1) * CUT; i += e) {
        if (cut) {
          // the mouths of the tunnels stay open
          const x = I0 * BIG + (i + 0.5) * SMALL,
            z = J0 * BIG + (j + 0.5) * SMALL;
          let open = false;
          for (const p of ports)
            if (abs((x - p.x) * cos(p.a) + (z - p.z) * sin(p.a)) < 13.5 && abs((x - p.x) * sin(p.a) - (z - p.z) * cos(p.a)) < 11)
              open = true;
          if (open) continue;
        }
        const p = put(i, j, e),
          q = put(i + e, j, e),
          r = put(i + e, j + e, e),
          t = put(i, j + e, e);
        bag.tri(p, r, q);
        bag.tri(p, t, r);
      }
    if (n + 1 === list.length || block(list[n + 1]) !== block(list[n])) {
      seen.clear();
      add(bag.mesh(mat), 0);
      yield;
      work = 0;
    } else if ((work += cut ? 6 : 1) > 24) {
      work = 0;
      yield;
    }
  }
}
/** The edge of the road from a to b, as exact as the road itself: a stone wall under a hill, else a low kerb, and the ground behind it */
export function* verge(add, a, b) {
  const mat = groundMaterial(),
    MID_ = [1.6, 3, 5, 7.5, 10.5];
  let n = 0;
  for (const side of [-1, 1])
    for (let s0 = a; s0 < b; s0 += 160) {
      const s1 = min(b, s0 + 160),
        N = ceil((s1 - s0) / 3.2);
      let was = -1;
      for (let q = 0; q <= N; q++) {
        const s = s0 + ((s1 - s0) * q) / N;
        if (inAir(s, 1) || s < TUN + 0.5 || s > L - TUN - 0.5 || (side === SNOWSIDE.side && s > MOUTH[0] + 0.1 && s < MOUTH[1] - 0.1)) {
          was = -1;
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
          pk = pad(s, side),
          sn = drift(s),
          hay = hayAt(p.y),
          town = s > PLACE.town[0] && s < PLACE.town[1],
          first = strip.n,
          lean = 0.05 + 0.08 * h,
          tall = pk > 0.6 ? 0.03 : h, // no kerb where one may pull in
          soilKind = pk > 0.5 || town ? 3 : 0;
        const put = (x, up, kind, nout, nup, high) => {
          const e = min(x, most),
            X = p.x + ox * e,
            Z = p.z + oz * e,
            bank = x > w + 0.3 ? 0.5 * sn * exp(-(((x - w - 1.2) / 0.9) ** 2)) * (0.6 + 0.8 * noise(s / 4, side * 3)) : 0, // the plough's
            y = (x > w + 1.2 ? land(X, Z).h : p.y + up) + bank,
            l = hypot(nout, nup);
          strip.vert(
            X,
            y,
            Z,
            (ox * nout) / l,
            nup / l,
            (oz * nout) / l,
            kind === 1 ? s : 0,
            kind === 1 ? up : 0,
            kind,
            kind ? high : hay,
            sn,
            p.y,
          );
        };
        put(w + 0.02, -0.3, stone, -1, 0.08, h);
        put(w + 0.02 + lean, tall, stone, -1, 0.08, h);
        put(w + 0.02 + lean, tall, 2, 0, 1, 0);
        put(w + 0.34 + lean, tall - 0.01, 2, 0, 1, 0);
        put(w + 0.36 + lean, tall - 0.03, soilKind, h > 0.8 ? -0.45 : 0.35, 1, 0);
        for (const e of MID_) {
          const x = min(w + e, most),
            g = land(p.x + ox * (x - 0.7), p.z + oz * (x - 0.7)).h,
            v = land(p.x + ox * (x + 0.7), p.z + oz * (x + 0.7)).h;
          put(w + e, 0, soilKind, clamp((g - v) / 1.4, -2, 2), 1, 0);
        }
        if (was >= 0)
          for (const c of [0, 2, 4, 5, 6, 7, 8]) {
            const A = was + c,
              B = was + c + 1,
              C = first + c + 1,
              D = first + c;
            if (side > 0) (strip.tri(A, B, C), strip.tri(A, C, D));
            else (strip.tri(A, C, B), strip.tri(A, D, C));
          }
        was = first;
        if (++n % 14 === 0) yield;
      }
      if (strip.t) add(strip.mesh(mat), (s0 + s1) / 2);
      yield;
    }
}

// ---------------------------------------------------------------- what grows there
/** Matrices and shades of one kind of plants, kept from stretch to stretch */
class Bed {
  constructor(k) {
    this.k = k;
    this.M = new Float32Array(16 * 512);
    this.A = new Float32Array(4 * 512);
    this.n = 0;
  }
  put(m, kind, shade, ref, snow) {
    if ((this.n + 1) * 16 > this.M.length) {
      const [M, A] = [new Float32Array(this.M.length * 2), new Float32Array(this.A.length * 2)];
      (M.set(this.M), A.set(this.A));
      ((this.M = M), (this.A = A));
    }
    this.M.set(m.elements, this.n * 16);
    const o = this.n++ * 4;
    ((this.A[o] = kind), (this.A[o + 1] = shade), (this.A[o + 2] = ref), (this.A[o + 3] = snow));
  }
}
const beds = [new Bed(0), new Bed(1)],
  RINGS = [
    [2.2, 9, 0.8, 1],
    [9, 19, 0.85, 1],
    [19, 36, 0.8, 1.05],
    [36, 64, 0.72, 1.15],
    [64, 120, 0.6, 1.3],
    [120, 240, 0.5, 1.6],
  ];
/** Woods below, thinner with the height; silver grass above, in the snow a few small firs. free(x, z, h, d, s, side): may something grow there? */
export function* plant(add, a, b, seed, free) {
  const mat = plantMaterial(),
    r = rng(seed),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    tree = plantGeometry(3),
    low = plantGeometry(2),
    put = (kind, x, y, z, w, h, ref, snow) => {
      M.compose(A.set(x, y, z), Q.setFromAxisAngle(UP, r() * 3.14), B.set(w, h, w));
      beds[kind < 4 ? 0 : 1].put(M, kind, r(), ref, snow);
    };
  let work = 0;
  for (let s0 = a; s0 < b; s0 += 200) {
    const bare = path.y(s0 + 100) > HAY[0]; // up here the grass has the slope to itself
    for (const side of [-1, 1])
      for (let s = s0; s < min(b, s0 + 200); s += 5.2) {
        for (const [from, to, chance, far] of RINGS) {
          if (r() > chance) continue;
          const d = from + r() * (to - from),
            q = s + r() * 5,
            k = path.curve(q) * side;
          if (k > 0.002 && d + 4 > 0.9 / k) continue;
          const w = half(q, side),
            { x, z } = path.pos(q, side * (w + d), 0, A),
            { h, y, d: dn } = land(x, z);
          if (dn < w + 2 || (dn < d - 6 && d > 30 && dn < d * 0.8)) continue; // nearer to another part of the road: that one plants it
          const hay = hayAt(h),
            grove = noise(x / 47 + 9, z / 47);
          if (!free(x, z, h, d, q, side)) continue;
          if (r() < hay * (grove > 0.7 ? 0.8 : 0.97)) continue;
          const snow = snowAt(h, x, z),
            leaf = noise(x / 30, z / 30 + 50) > 0.62 - 0.3 * step(HAY[0] - 60, HAY[0], h),
            big = (0.75 + r() * 0.5) * (1 - 0.45 * hay + 0.25 * snow);
          if (leaf && snow < 0.3) put(3, x, h - 0.4, z, 7.5 * big * far, 8.5 * big * far, y, snow * 0.8);
          else put(r() < 0.5 ? 0 : 1, x, h - 0.6, z, 6.6 * big * far, (14 + 7 * r()) * big * far * (1 - 0.3 * hay), y, snow);
        }
        // the edge of the road: grass and ferns; up on the shoulder whole slopes of silver grass
        for (let i = bare ? 11 : 2; i--;) {
          const wide = bare && i > 1,
            e = wide ? 1.6 + r() * r() * 58 : 0.8 + r() * 2.6,
            q = s + r() * 5,
            w = half(q, side) + e;
          if ((!wide && r() < 0.3) || inAir(q, 3) || q < TUN + 4 || q > L - TUN - 4 || path.curve(q) * side * w > 0.75) continue;
          if (e < 5 && pad(q, side) > 0.3) continue;
          const { x, z } = path.pos(q, side * w, 0, A),
            { h, y, d: dn } = land(x, z);
          if (dn < half(q, side) + 0.7 || (wide && dn < w - 3)) continue;
          const snow = snowAt(h, x, z);
          if (!free(x, z, h, wide ? max(1.7, e) : 0.5, q, side)) continue;
          if (wide && (noise(x / 13, z / 13) < 0.28 || r() < snow * 0.75)) continue;
          const grass = wide || (hayAt(h) > 0.2 && noise(q / 19, side * 7) > 0.45 - 0.45 * hayAt(h)),
            t = wide ? 1 + 0.35 * (e / 40) : 1;
          if (!grass && snow > 0.25) continue;
          put(
            grass ? 4 : 5,
            x,
            h - 0.12,
            z,
            (wide ? 1.5 + r() * 0.8 : 1.4) * t,
            (grass ? 0.75 + r() * 0.85 : 0.5 + r() * 0.5) * t,
            y,
            snow,
          );
        }
        if (++work % 6 === 0) yield;
      }
    for (const [i, bed] of beds.entries()) {
      if (!bed.n) continue;
      const g = (i ? low : tree).clone(),
        o = new THREE.InstancedMesh(g, mat, bed.n);
      o.instanceMatrix.array.set(bed.M.subarray(0, bed.n * 16));
      g.setAttribute('inst', new THREE.InstancedBufferAttribute(bed.A.slice(0, bed.n * 4), 4));
      bed.n = 0;
      o.computeBoundingSphere();
      if (i) o.layers.set(1); // too small to matter in the reflections on the cars
      add(o, s0 + 100, i ? 300 : 0);
      yield;
    }
  }
  tree.dispose();
  low.dispose();
}
/** The hot river from the hill to where it is lost in the dark, as a strip of dark water with white in it */
export function river(m) {
  const P = (t, w) => {
    const v = onRiver(t, w);
    return [v.x, v.y, v.z];
  };
  for (let t = -120; t < 260; t += 6)
    for (const [w0, w1, c, gloss] of [
      [-7, -3.4, '#3a5560', 0.35],
      [-3.4, 2.6, '#22424a', 0.8],
      [2.6, 7, '#41606a', 0.35],
    ])
      m.set(c, 0.02, gloss).quad(P(t + 6, w0), P(t, w0), P(t, w1), P(t + 6, w1));
}
/** Every material of the land once, for the start of the campaign */
export function landSample() {
  const g = plantGeometry(2),
    o = new THREE.InstancedMesh(g, plantMaterial(), 1);
  g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  return [groundMaterial(), o, flakes(), steam([[0, 0, 0, 1, 1, 0.5, [1, 1, 1]]])];
}
