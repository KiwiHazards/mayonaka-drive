// Driving effects: tyre smoke, skid marks, long-exposure tail lights, exhaust fire, sparks, dust and event markers.
// Seven draw calls in all. Particles are written once when born and then move on the GPU.
import { createSpills } from './spills.js';
import { THREE, U, GLSL, Atlas, lin, clamp } from './kit.js';

const PUFFS = 720,
  SKIDS = 2400,
  BITS = 320,
  GLOWN = 96,
  MARKS = 48,
  CARN = 8,
  RPTS = 48,
  JUMP = 6,
  SKID_LIFE = 12;
const KINDS = [
  'race',
  'time',
  'drift',
  'tofu',
  'duel',
  'garage',
  'dealer',
  'trap',
  'meet',
  'bar',
  'job',
  'shake',
  'jump',
  'patrol',
  'school',
  'hot',
];
const LABEL = [
  'レース',
  'タイム',
  'ドリフト',
  '豆腐',
  '対決',
  '整備',
  '販売',
  '速度',
  '集会',
  '酒場',
  '仕事',
  '追跡',
  '跳躍',
  '取締',
  '教習',
  '逃走',
];
// 13 x 13 pixel icons
const ICONS = [
  [
    '.............',
    '.#...........',
    '.###..##.....',
    '.###..##..##.',
    '.#..##..####.',
    '.#..##..##...',
    '.###..##..##.',
    '.###..##..##.',
    '.#..##..##...',
    '.#...........',
    '.#...........',
    '.#...........',
    '###..........',
  ],
  [
    '.....###.....',
    '......#......',
    '....#####..#.',
    '..##.....##..',
    '.#....#....#.',
    '.#....#....#.',
    '#.....#.....#',
    '#.....####..#',
    '#...........#',
    '.#.........#.',
    '.#.........#.',
    '..##.....##..',
    '....#####....',
  ],
  [
    '........###..',
    '......##...#.',
    '.....#..##.#.',
    '....#..#...#.',
    '....#..#..#..',
    '....#..#.....',
    '...#..#......',
    '..#..#.......',
    '.#..#........',
    '.#..#........',
    '.#..#...#....',
    '..#..#..##...',
    '..#..#.#####.',
  ],
  [
    '.............',
    '...#...#.....',
    '..#...#......',
    '...#...#.....',
    '.............',
    '....########.',
    '...#......##.',
    '..#......#.#.',
    '.########..#.',
    '.#......#..#.',
    '.#......#..#.',
    '.#......#.#..',
    '.########....',
  ],
  [
    '##.........##',
    '###.......###',
    '.###.....###.',
    '..###...###..',
    '...###.###...',
    '....#####....',
    '.....###.....',
    '....#####....',
    '.#.###.###.#.',
    '.###.....###.',
    '..##.....##..',
    '.####...####.',
    '##..#...#..##',
  ],
  [
    '.........###.',
    '........##...',
    '.......##....',
    '.......##...#',
    '.......###.##',
    '......#######',
    '.....###.###.',
    '....###......',
    '...###.......',
    '..###........',
    '.###.........',
    '##.#.........',
    '.##..........',
  ],
  [
    '.............',
    '.............',
    '....######...',
    '...#..#...#..',
    '..#...#....#.',
    '.###########.',
    '#...........#',
    '#.###...###.#',
    '##.#.#.#.#.##',
    '.##...#...##.',
    '..###...###..',
    '.............',
    '.#.#.#.#.#.#.',
  ],
  [
    '.............',
    '....#####....',
    '..##.....##..',
    '.#.........#.',
    '.#.......#.#.',
    '#.......#...#',
    '#......#....#',
    '#....###....#',
    '#....###....#',
    '.#.........#.',
    '.#..#####..#.',
    '..##.....##..',
    '....#####....',
  ],
  [
    '.............',
    '......#......',
    '.....###.....',
    '......#......',
    '......#......',
    '......#......',
    '..####.......',
    '.#....#####..',
    '#############',
    '##..#####..##',
    '#.##.###.##.#',
    '..##.....##..',
    '.............',
  ],
  [
    '.............',
    '.###########.',
    '..#.......#..',
    '...#.....#...',
    '...#######...',
    '....#####....',
    '.....###.....',
    '......#......',
    '......#......',
    '......#......',
    '......#......',
    '...#######...',
    '.............',
  ],
  [
    '.............',
    '.............',
    '.###########.',
    '.##.......##.',
    '.#.#.....#.#.',
    '.#..#...#..#.',
    '.#...#.#...#.',
    '.#....#....#.',
    '.#..##.##..#.',
    '.#.#.....#.#.',
    '.###########.',
    '.............',
    '.............',
  ],
  [
    '..#..###..#..',
    '...#.###.#...',
    '.#..#####..#.',
    '....#####....',
    '.............',
    '...#######...',
    '..#.......#..',
    '.###########.',
    '.#..#####..#.',
    '.###########.',
    '.###########.',
    '.##.......##.',
    '.............',
  ],
  [
    '.............',
    '.....####....',
    '...##....#...',
    '..#.......#..',
    '..........#..',
    '........#####',
    '.........###.',
    '..........#..',
    '....#........',
    '..###...###..',
    '#####...#####',
    '#####...#####',
    '#####...#####',
  ],
  [
    '......#......',
    '..#..###..#..',
    '.###########.',
    '.###########.',
    '.####.#.####.',
    '.###.....###.',
    '.####...####.',
    '..##..#..##..',
    '..#########..',
    '...#######...',
    '....#####....',
    '......#......',
    '.............',
  ],
  [
    '.............',
    '......#......',
    '....#####....',
    '..#########..',
    '#############',
    '..#########..',
    '....#####..#.',
    '..#...#...##.',
    '..##.....###.',
    '..#########..',
    '...#######...',
    '.............',
    '.............',
  ],
  [
    '......#......',
    '..#...#...#..',
    '...#.....#...',
    '.....###.....',
    '....#####....',
    '....#####....',
    '..#########..',
    '.............',
    '.##..##..##..',
    '.##..##..##..',
    '...##..##..##',
    '...##..##..##',
    '.............',
  ],
];

const premult = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const offset = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };

/** Instanced quad with `n` slots of vec4 attributes (names) in one interleaved buffer. */
function quads(n, names, matOpts, order) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const stride = names.length * 4,
    data = new Float32Array(n * stride),
    buf = new THREE.InstancedInterleavedBuffer(data, stride);
  buf.setUsage(THREE.DynamicDrawUsage);
  names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...matOpts }));
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.visible = false;
  g.instanceCount = 0;
  return { mesh, g, data, buf, stride };
}

export function createFx(scene) {
  const uT = { value: 0 },
    uTailP = { value: Array.from({ length: CARN }, () => new THREE.Vector3(0, -99, 0)) },
    uTailC = { value: Array.from({ length: CARN }, () => new THREE.Vector3()) };
  let ground = null; // height of the road under (x, z) where it is not level; null in the city, where it is 0
  const low = (x, z) => (ground ? ground(x, z) : 0),
    uHill = { value: 0 };
  let T = 0,
    frameNo = 0,
    nTail = 0;

  // ---------- smoke, mist and dust ----------
  const smoke = quads(
    PUFFS,
    ['aP', 'aV', 'aS'],
    {
      ...premult,
      uniforms: { ...U, uT, uTailP, uTailC, uHill },
      vertexShader: `attribute vec4 aP,aV,aS; uniform float uT,uHill; uniform vec3 uTailP[${CARN}],uTailC[${CARN}]; varying vec2 q; varying vec3 vP,vLit,vSh; varying float vA,vSeed,vAge,vKind,vUp; ${GLSL}
    void main(){ float age=uT-aP.w, t=age/aV.w; if(age<0.||t>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float kind=floor(aS.w), seed=fract(aS.w); float drag=2.2; vec3 c=aP.xyz+aV.xyz*(1.-exp(-drag*age))/drag; c.y+=age*age*(kind>1.5&&kind<2.5?.08:.22)+age*.12;
      float r=mix(aS.x,aS.y,1.-exp(-2.6*t)); float gy=(aP.y-.2)*uHill; c.y=max(c.y,gy+r*.42);
      vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      vec3 w=c+(rt*position.x*1.15+up*position.y)*r; vP=w; vUp=w.y-gy; q=position.xy; vSeed=seed; vAge=age; vKind=kind;
      vec3 sp; vec3 l=lampLight(c+vec3(0,.3,0),vec3(0,1,0),vec3(0,1,0),0.,sp); l=l/(1.+.55*max(l.r,max(l.g,l.b)));
      vec3 tl=vec3(0.); for(int i=0;i<${CARN};i++){ vec3 d=uTailP[i]-c; tl+=uTailC[i]/(1.+dot(d,d)*.55); }
      vec3 base=kind>6.5?vec3(.07,.064,.07):kind>5.5?vec3(.3,.285,.33):kind>1.5?vec3(.30,.22,.17):vec3(.62,.58,.74); vec3 amb=mix(vec3(.11,.10,.19),vec3(.11,.062,.03),uTun);
      vec3 hl=headLight(c,vec3(0,1,0))*.25;
      vSh=base*(amb+l*.16)+tl*.45+hl*.5; vLit=base*(amb*1.7+l*.75+vec3(.035,.03,.055))+tl*.3+hl;
      // Slide boost: kinds 3, 4 and 5 are mint, amber and pink, lit from inside so that they read at night and in the rain
      if(kind>2.5&&kind<5.5){ vec3 n=kind<3.5?vec3(.16,1.,.62):kind<4.5?vec3(1.,.5,.04):vec3(1.,.12,.55); vSh=n*.42+tl*.15; vLit=n*1.15+tl*.1; }
      if(kind>7.5){ vLit=mix(vec3(3.2,1.5,.3),vec3(1.7,.3,.03),smoothstep(0.,.8,t)); vSh=vec3(1.3,.22,.02)*(1.-t); } // fire
      float near=smoothstep(.8,3.2,length(c-cameraPosition));
      vA=aS.z*smoothstep(0.,.06,age)*pow(1.-t,1.35)*near; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `precision highp float; varying vec2 q; varying vec3 vP,vLit,vSh; varying float vA,vSeed,vAge,vKind,vUp; ${GLSL}
    void main(){ float an=vSeed*6.283+vAge*(vSeed-.5)*2.4; vec2 p=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
      float n=vnoise(p*1.9+vSeed*41.+vAge*.5)*.65+vnoise(p*4.3+vSeed*17.-vAge*.8)*.35;
      float r=length(q)+(n-.5)*.95; float a=1.-smoothstep(.34,1.,r); a*=a*(3.-2.*a); if(a<.004) discard;
      // two soft painted tones: a lit crown over a cool underside, like cel smoke
      float lit=smoothstep(-.18,.3,q.y*.75+(n-.5)*1.3); vec3 c=mix(vSh,vLit,lit);
      a*=vA*smoothstep(-.02,.3,vUp); float d=length(vP-cameraPosition), fg=fogAmt(d,vP.y); c=mix(c,fogCol((vP-cameraPosition)/d),fg);
      float solid=vKind==1.?.4:1.; gl_FragColor=vec4(c*a,a*solid); }`,
    },
    36,
  );
  smoke.g.instanceCount = PUFFS;
  let puffI = 0,
    puffEnd = 0;
  function puff(x, y, z, vx, vy, vz, life, r0, r1, alpha, kind) {
    const d = smoke.data,
      o = puffI * 12;
    puffI = (puffI + 1) % PUFFS;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = T;
    d[o + 4] = vx;
    d[o + 5] = vy;
    d[o + 6] = vz;
    d[o + 7] = life;
    d[o + 8] = r0;
    d[o + 9] = r1;
    d[o + 10] = alpha;
    d[o + 11] = kind + Math.random() * 0.999;
    smoke.buf.needsUpdate = true;
    puffEnd = Math.max(puffEnd, T + life);
  }

  // ---------- skid marks: a ring of short quads ----------
  const skidData = new Float32Array(SKIDS * 4 * 6),
    skidBuf = new THREE.InterleavedBuffer(skidData, 6);
  skidBuf.setUsage(THREE.DynamicDrawUsage);
  const skidG = new THREE.BufferGeometry();
  skidG.setAttribute('position', new THREE.InterleavedBufferAttribute(skidBuf, 3, 0));
  skidG.setAttribute('k', new THREE.InterleavedBufferAttribute(skidBuf, 3, 3));
  {
    const ix = new Uint16Array(SKIDS * 6);
    for (let i = 0; i < SKIDS; i++)
      ix.set(
        [0, 1, 2, 2, 1, 3].map(v => v + i * 4),
        i * 6,
      );
    skidG.setIndex(new THREE.BufferAttribute(ix, 1));
  }
  const skids = new THREE.Mesh(
    skidG,
    new THREE.ShaderMaterial({
      ...premult,
      ...offset,
      side: THREE.DoubleSide,
      uniforms: { ...U, uT },
      vertexShader: `attribute vec3 k; uniform float uT; varying vec3 vP; varying float a,v; void main(){ float age=uT-k.x; a=k.y*(1.-smoothstep(${(SKID_LIFE * 0.45).toFixed(1)},${SKID_LIFE.toFixed(1)},age)); v=k.z; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; varying vec3 vP; varying float a,v; ${GLSL} void main(){ if(uMirror>.5||a<.005) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d;
      float e=1.-smoothstep(.55,1.,abs(v)); float tread=.78+.22*step(.35,abs(fract(v*1.6+.5)-.5)*2.); float grain=.75+.5*vnoise(vP.xz*9.);
      float al=clamp(a*e*tread*grain,0.,.82); vec3 sp; lampLight(vP,vec3(0,1,0),V,.75,sp); sp=sp/(1.+sp*.6);
      vec3 c=vec3(.004,.004,.007)+sp*.07; float fg=fogAmt(d,0.); c=mix(c,fogCol(I/d),fg*.9); gl_FragColor=vec4(c*al,al); }`,
    }),
  );
  skids.frustumCulled = false;
  skids.renderOrder = 0.5;
  skids.visible = false;
  skidG.setDrawRange(0, 0);
  let skidN = 0,
    skidI = 0,
    skidEnd = 0;
  const skidVert = (i, x, z, a, v) => {
    const o = i * 6;
    skidData[o] = x;
    skidData[o + 1] = 0.012 + low(x, z);
    skidData[o + 2] = z;
    skidData[o + 3] = T;
    skidData[o + 4] = a;
    skidData[o + 5] = v;
  };
  const spills = createSpills({ low, uT, look: { ...premult, ...offset } }); // oil, coolant, fuel
  // wheel trail state: [on, ax, az, lx, lz, rx, rz, a, seg, hasEdge]
  function skid(w, x, z, amt) {
    if (amt <= 0) {
      w[0] = 0;
      return;
    }
    const dx = x - w[1],
      dz = z - w[2],
      d = Math.hypot(dx, dz);
    if (!w[0] || d > JUMP) {
      w[0] = 1;
      w[1] = x;
      w[2] = z;
      w[8] = -1;
      w[9] = 0;
      w[7] = 0;
      return;
    }
    if (d < 0.03) return;
    const px = (-dz / d) * 0.14,
      pz = (dx / d) * 0.14;
    if (!w[9]) {
      w[3] = w[1] + px;
      w[4] = w[2] + pz;
      w[5] = w[1] - px;
      w[6] = w[2] - pz;
      w[9] = 1;
    }
    if (w[8] < 0) {
      w[8] = skidI;
      skidI = (skidI + 1) % SKIDS;
      skidN = Math.max(skidN, w[8] + 1);
      skidG.setDrawRange(0, skidN * 6);
    }
    const v = w[8] * 4;
    skidVert(v, w[3], w[4], w[7], -1);
    skidVert(v + 1, w[5], w[6], w[7], 1);
    skidVert(v + 2, x + px, z + pz, amt, -1);
    skidVert(v + 3, x - px, z - pz, amt, 1);
    skidBuf.addUpdateRange(v * 6, 24);
    skidBuf.needsUpdate = true;
    skidEnd = T + SKID_LIFE;
    if (d > 0.6) {
      w[1] = x;
      w[2] = z;
      w[3] = x + px;
      w[4] = z + pz;
      w[5] = x - px;
      w[6] = z - pz;
      w[7] = amt;
      w[8] = -1;
    }
  }

  // ---------- tail light ribbons: rebuilt every frame from each car's recent path ----------
  const RV = CARN * 2 * RPTS * 2,
    ribData = new Float32Array(RV * 7),
    ribBuf = new THREE.InterleavedBuffer(ribData, 7);
  ribBuf.setUsage(THREE.DynamicDrawUsage);
  const ribG = new THREE.BufferGeometry();
  ribG.setAttribute('position', new THREE.InterleavedBufferAttribute(ribBuf, 3, 0));
  ribG.setAttribute('dir', new THREE.InterleavedBufferAttribute(ribBuf, 3, 3));
  ribG.setAttribute('s', new THREE.InterleavedBufferAttribute(ribBuf, 1, 6));
  const ribIx = new Uint16Array(CARN * 2 * (RPTS - 1) * 6);
  ribG.setIndex(new THREE.BufferAttribute(ribIx, 1));
  ribG.index.setUsage(THREE.DynamicDrawUsage);
  // `s` packs brightness (integer part, in 1/100), 32768 more for the car whose trails are coloured (uTrail), and the side of the strip
  // (fraction .25 or .75)
  const uTrail = { value: new THREE.Vector4() };
  const ribbons = new THREE.Mesh(
    ribG,
    new THREE.ShaderMaterial({
      ...additive,
      side: THREE.DoubleSide,
      uniforms: { ...U, uTrail },
      vertexShader: `attribute vec3 dir; attribute float s; varying float v,a,own; varying vec3 vP; uniform float uPx;
    void main(){ float side=fract(s)>.5?1.:-1.; own=step(32768.,s); a=floor(s-own*32768.)/100.; v=side; vec3 to=position-cameraPosition; float d=length(to); vec3 n=cross(dir,to); n/=max(length(n),1e-4); vec3 w=position+n*side*(.065+.0007*d*uPx); vP=w; a*=smoothstep(.8,3.5,d); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `precision highp float; varying float v,a,own; varying vec3 vP; uniform vec4 uTrail; ${GLSL} void main(){ float x=abs(v); float core=1.-smoothstep(.05,.34,x), halo=pow(max(0.,1.-x),2.); vec3 c=vec3(1.,.035,.06)*halo*.55+vec3(1.,.16,.14)*core; c=mix(c,uTrail.rgb*(halo*.7+core*1.1)+core*.12,own*uTrail.a); float fg=fogAmt(length(vP-cameraPosition),vP.y); gl_FragColor=vec4(c*a*(1.-fg*.7)*(uMirror>.5?.7:1.),1.); }`,
    }),
  );
  ribbons.frustumCulled = false;
  ribbons.renderOrder = 38;
  ribbons.visible = false;

  // ---------- flames, flares and light on the road (rebuilt every frame) ----------
  const glow = quads(
    GLOWN,
    ['aP', 'aA', 'aC'],
    {
      ...additive,
      ...offset,
      uniforms: { ...U, uT },
      vertexShader: `attribute vec4 aP,aA,aC; uniform float uT; varying vec2 q; varying vec3 vC,vP; varying float m,sd;
    void main(){ m=aP.w; q=position.xy; vC=aC.rgb; sd=aC.w; vec3 w;
      if(m<.5){ vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); w=aP.xyz+(rt*q.x+up*q.y)*aA.w; }
      else if(m<1.5){ float t=q.y*.5+.5; vec3 side=cross(aA.xyz,aP.xyz-cameraPosition); side/=max(length(side),1e-4); vec3 ax=normalize(aA.xyz); float L=length(aA.xyz);
        w=aP.xyz+aA.xyz*(t*1.12-.12)+side*q.x*aA.w; vec3 tc=normalize(cameraPosition-aP.xyz); float end=abs(dot(ax,tc)); w+=cross(side,tc)*q.y*aA.w*smoothstep(.8,1.,end); }
      else { vec3 f=aA.xyz, r=vec3(-f.z,0.,f.x); w=aP.xyz+f*q.y+normalize(r)*q.x*aA.w; }
      vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `precision highp float; uniform float uT; varying vec2 q; varying vec3 vC,vP; varying float m,sd; ${GLSL}
    void main(){ vec3 c;
      if(m<.5){ float r=length(q); if(r>1.) discard; c=vC*(pow(1.-r,3.)+.5*pow(max(0.,1.-r*3.),2.)); }
      else if(m<1.5){ float t=q.y*.5+.5; float wob=vnoise(vec2(t*7.-uT*38.,sd*19.)); float w=(.45+.75*sin(min(t*2.2,1.)*1.9))*(1.-t*.75)*(.75+.5*wob); float x=abs(q.x+(wob-.5)*.35*t)/max(w,.02);
        float body=(1.-smoothstep(.25,1.,x))*(1.-smoothstep(.55,1.,t+(wob-.5)*.25))*smoothstep(0.,.08,t); if(body<.004) discard;
        float core=(1.-smoothstep(0.,.55,x))*(1.-smoothstep(.1,.7,t)); float dia=pow(.5+.5*cos(t*26.-uT*9.),6.)*core;
        // vC is the outer colour; blue jets get a violet heart and a pink rim, orange pops a pale yellow one
        float blue=step(vC.r,vC.b); vec3 heart=mix(vec3(1.,.82,.4)*3.4,vec3(.45,.4,1.)*4.2,blue); vec3 rim=mix(vec3(1.,.16,.03)*1.3,vec3(1.,.14,.62)*1.7,blue);
        c=mix(mix(vC,rim,smoothstep(.35,.85,x+t*.35)),heart,core)*body+heart*dia*.7; c*=length(vC)*.32; }
      else { if(uMirror>.5) discard; float r=length(q); if(r>1.) discard; c=vC*pow(1.-r,2.)*(.8+.4*vnoise(vP.xz*5.)); }
      float d=length(vP-cameraPosition); gl_FragColor=vec4(c*smoothstep(.3,2.,d)*(1.-fogAmt(d,vP.y)*.8),1.); }`,
    },
    39,
  );
  let nGlow = 0;
  function addGlow(x, y, z, mode, ax, ay, az, w, r, g, b, seed) {
    if (nGlow >= GLOWN) return;
    const d = glow.data,
      o = nGlow++ * 12;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = mode;
    d[o + 4] = ax;
    d[o + 5] = ay;
    d[o + 6] = az;
    d[o + 7] = w;
    d[o + 8] = r;
    d[o + 9] = g;
    d[o + 10] = b;
    d[o + 11] = seed;
  }

  // ---------- sparks and shards (simulated here, a few hundred at most) ----------
  const bits = quads(
    BITS,
    ['aP', 'aT', 'aC'],
    {
      ...premult,
      uniforms: { ...U },
      vertexShader: `attribute vec4 aP,aT,aC; uniform float uPx; varying vec2 q; varying vec4 c; varying vec3 vP;
    void main(){ q=position.xy; c=aC; float t=q.y*.5+.5; vec3 p=aP.xyz+aT.xyz*t; vec3 to=p-cameraPosition; float d=length(to); vec3 s=cross(aT.xyz,to); s/=max(length(s),1e-5); float w=aT.w+.0006*d*uPx*step(aC.a,.01); p+=s*q.x*w; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `precision highp float; varying vec2 q; varying vec4 c; varying vec3 vP; ${GLSL} void main(){ if(uMirror>.5&&vP.y<.05) discard;
      if(c.a<.01){ float t=q.y*.5+.5; float k=(1.-abs(q.x))*(1.-t*t); gl_FragColor=vec4(c.rgb*k,0.); }
      else { vec3 sp; vec3 l=lampLight(vP,vec3(0,1,0),normalize(cameraPosition-vP),.8,sp); float a=c.a*step(abs(q.x),1.-abs(q.y)*.6); gl_FragColor=vec4((c.rgb*(l*.3+.06)+sp*.12)*a,a); } }`,
    },
    41,
  );
  // per bit: x y z vx vy vz age life kind
  const bs = new Float32Array(BITS * 9);
  let bitI = 0,
    bitLive = 0;
  function bit(x, y, z, vx, vy, vz, life, kind) {
    const o = bitI * 9;
    bitI = (bitI + 1) % BITS;
    bs[o] = x;
    bs[o + 1] = y;
    bs[o + 2] = z;
    bs[o + 3] = vx;
    bs[o + 4] = vy;
    bs[o + 5] = vz;
    bs[o + 6] = 0;
    bs[o + 7] = life;
    bs[o + 8] = kind;
    bitLive = 1;
  }
  const flashes = new Float32Array(12 * 5);
  let flashI = 0; // x y z age strength
  const flash = (x, y, z, k) => {
    const o = flashI * 5;
    flashI = (flashI + 1) % 12;
    flashes[o] = x;
    flashes[o + 1] = y;
    flashes[o + 2] = z;
    flashes[o + 3] = 0;
    flashes[o + 4] = k;
  };

  function stepBits(dt) {
    let n = 0;
    const d = bits.data;
    for (let i = 0; i < BITS; i++) {
      const o = i * 9,
        life = bs[o + 7];
      if (!life) continue;
      const age = (bs[o + 6] += dt);
      if (age >= life) {
        bs[o + 7] = 0;
        continue;
      }
      const kind = bs[o + 8];
      if (dt) {
        bs[o + 4] -= 9.8 * dt;
        const drag = 1 - dt * (kind ? 1.4 : 0.5);
        bs[o + 3] *= drag;
        bs[o + 5] *= drag;
        bs[o] += bs[o + 3] * dt;
        bs[o + 1] += bs[o + 4] * dt;
        bs[o + 2] += bs[o + 5] * dt;
        const lie = 0.02 + low(bs[o], bs[o + 2]);
        if (bs[o + 1] < lie) {
          bs[o + 1] = lie;
          bs[o + 4] = Math.abs(bs[o + 4]) * (kind ? 0.25 : 0.45);
          bs[o + 3] *= 0.75;
          bs[o + 5] *= 0.75;
        }
      }
      const q = n++ * 12,
        vx = bs[o + 3],
        vy = bs[o + 4],
        vz = bs[o + 5],
        f = 1 - age / life;
      d[q] = bs[o];
      d[q + 1] = bs[o + 1];
      d[q + 2] = bs[o + 2];
      d[q + 3] = 0;
      if (kind) {
        const l = 0.09 + (i % 5) * 0.025,
          s = age * (9 + (i % 7));
        d[q + 4] = Math.cos(s + i) * l;
        d[q + 5] = Math.sin(s * 1.3) * l * 0.6;
        d[q + 6] = Math.sin(s + i) * l;
        d[q + 7] = 0.025 + (i % 3) * 0.012;
        d[q + 8] = 0.55;
        d[q + 9] = 0.52;
        d[q + 10] = 0.6;
        d[q + 11] = Math.min(1, f * 2);
      } else {
        const k = Math.min(0.04, age);
        d[q + 4] = -vx * k;
        d[q + 5] = -vy * k;
        d[q + 6] = -vz * k;
        d[q + 7] = 0.012;
        const h = f * f;
        d[q + 8] = 7 * f;
        d[q + 9] = 1.2 * f + 4 * h;
        d[q + 10] = 0.25 * f + 2 * h * f;
        d[q + 11] = 0;
      }
    }
    bits.g.instanceCount = n;
    bits.mesh.visible = n > 0;
    if (n) {
      bits.buf.needsUpdate = true;
    }
    bitLive = n;
  }

  // ---------- event markers ----------
  // Light only: a marker writes alpha 0, so it can never darken the picture. MSAA can carry q a little past the
  // quad's edge, so every pow() base here is held at zero or more (NaN there grows into a black block in the bloom).
  const CW = 72,
    CH = 88,
    cv = document.createElement('canvas');
  cv.width = CW * KINDS.length;
  cv.height = CH;
  const atlas = new THREE.CanvasTexture(cv);
  atlas.magFilter = THREE.NearestFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  // red = lit tube, green = soft glow around it
  function paintAtlas() {
    const g = cv.getContext('2d', { willReadFrequently: true }),
      t = document.createElement('canvas');
    t.width = cv.width;
    t.height = cv.height;
    const h = t.getContext('2d');
    KINDS.forEach((_, k) => {
      const x = k * CW;
      h.fillStyle = '#f00';
      for (const [rx, ry, rw, rh] of [
        [8, 2, CW - 16, 2],
        [8, CH - 4, CW - 16, 2],
        [2, 8, 2, CH - 16],
        [CW - 4, 8, 2, CH - 16],
        [4, 4, 4, 2],
        [4, 6, 2, 2],
        [CW - 8, 4, 4, 2],
        [CW - 6, 6, 2, 2],
        [4, CH - 6, 4, 2],
        [4, CH - 8, 2, 2],
        [CW - 8, CH - 6, 4, 2],
        [CW - 6, CH - 8, 2, 2],
      ])
        h.fillRect(x + rx, ry, rw, rh);
      ICONS[k].forEach((row, j) => [...row].forEach((c, i) => c === '#' && h.fillRect(x + 10 + i * 4, 9 + j * 4, 4, 4)));
      const size = 16,
        w = Atlas.measure(LABEL[k], size);
      Atlas.text(h, LABEL[k], x + Math.round((CW - w) / 2), 65, '#f00', size); // the font's own pixel size
    });
    g.fillStyle = '#000';
    g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'lighter';
    g.filter = 'blur(4px)';
    g.drawImage(t, 0, 0);
    const soft = g.getImageData(0, 0, cv.width, cv.height);
    g.filter = 'none';
    g.fillStyle = '#000';
    g.globalCompositeOperation = 'source-over';
    g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(t, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i] > 90 ? 255 : 0;
      d.data[i + 1] = Math.min(255, soft.data[i] * 1.7);
      d.data[i + 2] = 0;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    atlas.needsUpdate = true;
  }
  paintAtlas();
  document.fonts?.ready.then(paintAtlas);
  const marks = quads(
    MARKS * 3,
    ['aP', 'aC', 'aX'],
    {
      ...premult,
      ...offset,
      uniforms: { ...U, uT, uMap: { value: atlas } },
      vertexShader: `attribute vec4 aP,aC,aX; uniform float uT; varying vec2 q,uvA; varying vec3 vC,vP; varying float m,sd,dist;
    void main(){ m=aP.w; q=position.xy; vC=aC.rgb; sd=aX.y; vec3 base=aP.xyz; dist=length(base-cameraPosition); vec3 w; uvA=vec2(0.);
      vec3 rt=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]); rt/=max(length(rt),1e-4);
      if(m<.5){ float H=22.+min(dist,400.)*.04; float half_=max(.34,dist*.0042); w=base+rt*q.x*half_+vec3(0,(q.y*.5+.5)*H,0); }
      else if(m<1.5){ vec3 f=vec3(sin(aX.x),0.,-cos(aX.x)), r=vec3(cos(aX.x),0.,sin(aX.x)); w=base+(r*q.x+f*q.y)*4.1; w.y+=.025+dot(w.xz-base.xz,aX.zw); }
      else { float s=max(1.,dist*.019); float bob=sin(uT*1.6+sd*6.)*.09; w=base+rt*q.x*.925*s+vec3(0,4.+bob+(s-1.)*1.7+q.y*1.13*s,0); uvA=vec2((aC.w+q.x*.5+.5)/${KINDS.length}.,q.y*.5+.5); }
      vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `precision highp float; uniform float uT; uniform sampler2D uMap; varying vec2 q,uvA; varying vec3 vC,vP; varying float m,sd,dist; ${GLSL}
    void main(){ vec3 c=vec3(0.); float far=smoothstep(40.,260.,dist);
      vec3 hot=mix(vC,vec3(1.),.55);
      if(m<.5){ float x=abs(q.x), y=q.y*.5+.5; float line=1.-smoothstep(.06,.17,x), halo=pow(max(0.,1.-x),2.5); float fade=pow(max(0.,1.-y),1.7); float tick=smoothstep(.93,1.,fract(y*7.-uT*.22+sd));
        float near=smoothstep(6.,45.,dist); c=(vC*halo*.3+hot*line*(.55+tick*1.6))*fade*(.3+.7*near+far*.5)*smoothstep(0.,.012,y); }
      else if(m<1.5){ if(uMirror>.5) discard; float r=length(q)*4.1, an=atan(q.x,q.y); float fw=fwidth(r)+.02;
        float ring=1.-smoothstep(.055,.055+fw,abs(r-3.5)); float dash=step(.34,fract((an/6.2832+uT*.035)*24.)); float thin=(1.-smoothstep(.02,.02+fw,abs(r-3.05)))*dash;
        float arc=(1.-smoothstep(.1,.1+fw,abs(r-3.78)))*step(.62,fract((an/6.2832-uT*.06)*3.));
        vec2 p=q*4.1; float ch=0.; for(int i=0;i<2;i++){ float cy=p.y-float(i)*.75+.35+abs(p.x)*.7; ch+=(1.-smoothstep(.07,.07+fw,abs(cy)))*step(abs(p.x),.9)*(.55+.45*sin(uT*3.-float(i)*1.4)); }
        float spill=pow(max(0.,1.-abs(r-3.5)/.75),2.)*.2+pow(max(0.,1.-r/3.5),1.5)*.05;
        c=mix(vC,hot,.5)*ring*1.2+vC*(thin*1.1+arc*1.7+ch*.9+spill*.7); c*=1.-smoothstep(90.,300.,dist)*.6; }
      else { vec4 t=texture2D(uMap,uvA); float tube=t.r, gl=t.g; float frame=step(.86,max(abs(q.x),abs(q.y)*.98));
        c=(mix(mix(vC,hot,.6),vC,frame*.8)*tube*(1.05+far*1.9)+vC*gl*(.22+far*1.3)); }
      float fg=fogAmt(dist,vP.y)*.45; gl_FragColor=vec4(c*(1.-fg),0.); }`,
    },
    30,
  );
  const markers = new Map();
  let marksDirty = false;
  const colorOf = c =>
    Array.isArray(c) ? c : c?.isColor ? [c.r, c.g, c.b] : typeof c === 'number' ? new THREE.Color(c).toArray() : lin(c || '#ff5a8a');
  function writeMarks() {
    const d = marks.data;
    let n = 0;
    for (let part = 0; part < 3; part++)
      for (const m of markers.values()) {
        if (!m.on || n >= MARKS * 3) continue;
        const o = n++ * 12;
        d[o] = m.x;
        const h = low(m.x, m.z);
        d[o + 1] = h;
        d[o + 2] = m.z;
        d[o + 3] = part;
        d[o + 4] = m.c[0];
        d[o + 5] = m.c[1];
        d[o + 6] = m.c[2];
        d[o + 7] = m.kind;
        d[o + 8] = m.a;
        d[o + 9] = m.phase;
        d[o + 10] = ground ? (low(m.x + 2, m.z) - low(m.x - 2, m.z)) / 4 : 0;
        d[o + 11] = ground ? (low(m.x, m.z + 2) - low(m.x, m.z - 2)) / 4 : 0;
      }
    // shafts, then rings, then signs, so a sign is never washed over by its own shaft
    marks.g.instanceCount = n;
    marks.mesh.visible = n > 0;
    marks.buf.needsUpdate = true;
    marksDirty = false;
  }

  scene.add(spills.mesh, skids, marks.mesh, smoke.mesh, ribbons, glow.mesh, bits.mesh);

  // ---------- per car ----------
  const cars = new Map(),
    newCar = () => ({
      seen: 0,
      x: 1e9,
      z: 1e9,
      vx: 0,
      vz: 0,
      acc: 0,
      mist: 0,
      nitro: -1,
      pop: 0,
      popLen: 0,
      th: 0,
      brake: 0,
      len: 0,
      bright: 0,
      hx: 0,
      wheels: [0, 1, 2, 3].map(() => new Float64Array(10)),
      lamps: [0, 1].map(() => ({ p: new Float32Array(RPTS * 3), head: 0, n: 0, hx: 0, hy: 0, hz: 0 })),
    });
  const breakTrails = c => {
    c.lamps.forEach(l => (l.n = 0));
    c.wheels.forEach(w => (w[0] = 0));
  };
  const W = new Float64Array(3);
  const world = (e, x, y, z) => {
    W[0] = e[0] * x + e[4] * y + e[8] * z + e[12];
    W[1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    W[2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    return W;
  };

  const TINTS = [
    [0.04, 0.3, 0.17],
    [0.34, 0.16, 0.01],
    [0.34, 0.03, 0.18],
  ];
  let splash = null; // the water a car's wheels throw up, js/splash.js
  function car(id, st, dt) {
    let c = cars.get(id);
    if (!c) cars.set(id, (c = newCar()));
    c.seen = frameNo;
    splash?.(id, st, dt);
    const e = st.m.elements,
      sp = st.specs,
      speed = Math.abs(st.speed || 0),
      rain = st.rain || 0;
    const jumped = Math.hypot(e[12] - c.x, e[14] - c.z) > JUMP;
    if (jumped) {
      breakTrails(c);
      c.vx = c.vz = 0;
    } else if (dt > 0) {
      c.vx = (e[12] - c.x) / dt;
      c.vz = (e[14] - c.z) / dt;
    }
    c.x = e[12];
    c.z = e[14];
    const bx = e[8],
      by = e[9],
      bz = e[10], // the car's +z, pointing backwards
      rise = ground ? by : 0,
      lie = (p, h) => (ground ? p[1] + h : h); // light and spray lie on the road

    // tail lamps: the outermost pair
    let li = 0,
      ri = 0;
    for (let i = 1; i < sp.tail.length; i++) {
      if (sp.tail[i][0] < sp.tail[li][0]) li = i;
      if (sp.tail[i][0] > sp.tail[ri][0]) ri = i;
    }
    c.len = 14 * Math.pow(clamp((speed * 3.6 - 105) / 145, 0, 1), 0.85);
    c.bright = (st.brake > 0.1 ? 3.4 : 1.5) * clamp((speed * 3.6 - 105) / 40, 0, 1) * (1 - 0.25 * (st.tun || 0));
    const out = st.unlit && !(st.brake > 0.1); // lamps switched off: no tail lights either
    // a skill chain gives your own trails its colour, and makes them longer
    const trail = st.trail;
    c.own = 0;
    if (trail?.k > 0) {
      const fast = clamp((speed * 3.6 - 45) / 90, 0, 1);
      c.own = 32768;
      c.len = Math.max(c.len * (1 + 0.6 * trail.k), 11 * trail.k * fast);
      c.bright = Math.max(c.bright, 1.9 * fast * (0.6 + trail.k));
      uTrail.value.set(trail.c[0], trail.c[1], trail.c[2], Math.min(1, trail.k * 1.6));
    }
    if (out) c.bright = 0;
    let tx = 0,
      ty = 0,
      tz = 0;
    for (let k = 0; k < 2; k++) {
      const t = sp.tail[k ? ri : li],
        p = world(e, t[0], t[1], t[2] + 0.03),
        l = c.lamps[k];
      l.hx = p[0];
      l.hy = p[1];
      l.hz = p[2];
      tx += p[0] / 2;
      ty += p[1] / 2;
      tz += p[2] / 2;
      const last = ((l.head + RPTS - 1) % RPTS) * 3,
        moved = l.n ? Math.hypot(p[0] - l.p[last], p[2] - l.p[last + 2]) : 1e9;
      if (moved > 0.34) {
        if (moved > JUMP) l.n = 0;
        l.p[l.head * 3] = p[0];
        l.p[l.head * 3 + 1] = p[1];
        l.p[l.head * 3 + 2] = p[2];
        l.head = (l.head + 1) % RPTS;
        l.n = Math.min(RPTS, l.n + 1);
      }
    }

    // nitro and exhaust pops
    const nit = st.nitro ? 1 : 0;
    c.nitro = c.nitro < 0 ? nit : c.nitro + (nit - c.nitro) * Math.min(1, dt * 14);
    if (dt > 0) {
      c.pop = Math.max(0, c.pop - dt);
      if (st.shift && st.throttle > 0.2 && speed > 8) c.pop = c.popLen = 0.13;
      else if (c.th > 0.6 && st.throttle < 0.2 && speed > 22) c.pop = c.popLen = 0.22;
      c.th = st.throttle;
    }
    const n = c.nitro,
      big = st.roar || 1,
      f = c.popLen ? c.pop / c.popLen : 0,
      flick = 0.85 + 0.15 * Math.sin(T * 61 + e[12]);
    const rave = st.rave > 0 && n > 0.03 ? st.rave : 0, // house mode: the flames go through the colours
      hue = k => (0.5 + 0.5 * Math.cos(6.283 * (T * 0.9 + k))) ** 2;
    for (let i = 0; i < sp.exhausts.length; i++) {
      const x = sp.exhausts[i],
        p = world(e, x[0], x[1], x[2] + 0.02);
      if (rave) {
        const L = (1.15 + 0.3 * Math.sin(T * 47 + i * 2)) * n * flick * big;
        for (let j = 0; j < 2; j++) {
          const h = i * 0.5 + j * 0.3,
            q = L * (1 - j * 0.45);
          addGlow(
            p[0],
            p[1],
            p[2],
            1,
            bx * q,
            by * q,
            bz * q,
            0.15 * n * (0.6 + 0.4 * big),
            1.5 * hue(h),
            1.5 * hue(h + 0.33),
            1.5 * hue(h + 0.67),
            i * 0.37 + j,
          );
        }
        addGlow(p[0] + bx * 0.12, p[1], p[2] + bz * 0.12, 0, 0, 0, 0, 0.5, 0.7 * hue(i), 0.7 * hue(i + 0.33), 0.7 * hue(i + 0.67), 0);
      } else if (n > 0.03) {
        const L = (0.95 + 0.25 * Math.sin(T * 47 + i * 2)) * n * flick * big;
        addGlow(p[0], p[1], p[2], 1, bx * L, by * L, bz * L, 0.13 * n * (0.6 + 0.4 * big), 0.3, 0.25, 2.6 * n, i * 0.37);
        addGlow(p[0] + bx * 0.12, p[1], p[2] + bz * 0.12, 0, 0, 0, 0, 0.42, 0.28 * n, 0.12 * n, 0.85 * n, 0);
      } else if (f > 0 && (i === 0 || c.popLen > 0.2)) {
        const L = (0.55 + 0.45 * Math.sin((1 - f) * 2.6)) * (c.popLen > 0.2 ? 1.25 : 1) * (0.75 + 0.25 * Math.sin(T * 90 + i));
        addGlow(p[0], p[1], p[2], 1, bx * L, by * L, bz * L, 0.075 + 0.055 * f, 2.6 * f + 0.6, 0.8 * f, 0.12, i * 0.37 + T);
        addGlow(p[0] + bx * 0.15, p[1], p[2] + bz * 0.15, 0, 0, 0, 0, 0.18 * f + 0.05, 1.1 * f, 0.42 * f, 0.1 * f, 0);
      }
    }
    if (n > 0.03 || f > 0) {
      const p = world(e, 0, 0, sp.exhausts[0][2] + 1.3);
      const k = n > 0.03 ? n * flick : f * 0.55;
      addGlow(
        p[0],
        lie(p, 0.03),
        p[2],
        2,
        bx * 3.6,
        rise * 3.6,
        bz * 3.6,
        1.9,
        (rave ? 0.8 * hue(0) : n > 0.03 ? 0.2 : 0.75) * k,
        (rave ? 0.6 * hue(0.33) : n > 0.03 ? 0.09 : 0.28) * k,
        (rave ? 0.9 * hue(0.67) : n > 0.03 ? 0.7 : 0.05) * k,
        0,
      );
      if (n > 0.03)
        addGlow(
          p[0] - bx * 0.8,
          lie(p, 0.032) - rise * 0.8,
          p[2] - bz * 0.8,
          2,
          bx * 1.2,
          rise * 1.2,
          bz * 1.2,
          1.1,
          (rave ? 0.5 * hue(0.3) : 0.5) * k,
          (rave ? 0.4 * hue(0.63) : 0.08) * k,
          (rave ? 0.6 * hue(0.97) : 0.42) * k,
          0,
        );
    }
    // red light that the lamps throw on the road, and onto the smoke
    {
      const p = world(e, 0, 0, sp.tail[li][2] + 0.7),
        k = st.brake > 0.1 ? 0.2 : out ? 0 : 0.055;
      addGlow(p[0], lie(p, 0.028), p[2], 2, bx * 1.7, rise * 1.7, bz * 1.7, 1.35, k, k * 0.03, k * 0.06, 0);
    }
    if (nTail < CARN) {
      uTailP.value[nTail].set(tx + bx * 0.35, ty, tz + bz * 0.35);
      uTailC.value[nTail].set((st.brake > 0.1 ? 0.85 : out ? 0 : 0.21) + n * 0.2 + f * 0.8, 0.025 + f * 0.25 + n * 0.1, 0.04 + n * 1.3);
      nTail++;
    }

    // skid marks and smoke
    const slip = clamp(((st.slip || 0) - 0.25) / 0.75, 0, 1),
      lock = clamp(((st.lock || 0) - 0.25) / 0.75, 0, 1),
      moving = speed > 2 || (st.throttle > 0.5 && (st.slip || 0) > 0.25) || !!st.four,
      tint = st.tint | 0, // Slide boost: 1 to 3 colours the rear smoke
      four = st.four || null, // real handling: how much each wheel locks, spins or slides, js/real.js
      most = four ? Math.max(...four) : 0;
    for (let i = 0; i < 4; i++) {
      const wh = sp.wheels[i],
        k = four ? four[i] : i < 2 ? lock : slip,
        p = world(e, wh[0], 0, wh[1]);
      skid(c.wheels[i], p[0], p[2], k > 0 ? (0.6 + 0.4 * k) * (1 - rain * 0.55) : 0);
    }
    for (let q = 0; q < 2 && st.embers; q++)
      if (st.embers[q] > 0.12)
        // glowing brakes light the road beside their wheels
        for (let i = q * 2; i < q * 2 + 2; i++) {
          const p = world(e, sp.wheels[i][0] * 1.16, 0, sp.wheels[i][1]),
            a = st.embers[q] ** 1.5 * 0.42;
          addGlow(p[0], lie(p, 0.033), p[2], 2, bx * 0.6, rise * 0.6, bz * 0.6, 0.5, a, a * 0.17, a * 0.015, 0);
        }
    if (tint) {
      // the colour on the road under the rear wheels, as a neon sign would lay it
      const col = TINTS[tint - 1];
      for (let i = 2; i < 4; i++) {
        const p = world(e, sp.wheels[i][0], 0, sp.wheels[i][1] + 0.3);
        addGlow(p[0], lie(p, 0.033), p[2], 2, bx * 1.3, rise * 1.3, bz * 1.3, 0.85, col[0], col[1], col[2], 0);
      }
    }
    if (dt > 0 && moving && (four ? most > 0.1 || tint : slip > 0 || lock > 0 || tint)) {
      const wet = rain > 0.5;
      c.acc += dt * (14 + 30 * (four ? Math.max(most, tint ? 0.45 : 0) : Math.max(slip, lock * 0.7, tint ? 0.45 : 0)));
      while (c.acc >= 1) {
        c.acc -= 1;
        for (let i = four ? 0 : slip > 0 || tint ? 2 : 0; i < (four || slip > 0 || tint ? 4 : 2); i++) {
          const k = four ? Math.max(four[i], i > 1 && tint ? 0.45 : 0) : i < 2 ? lock * 0.7 : tint ? Math.max(slip, 0.45) : slip;
          if (four && k < 0.1 + 0.5 * Math.random()) continue; // as many as the wheel deserves
          const tinted = tint && i > 1,
            wh = sp.wheels[i],
            p = world(e, wh[0] * 1.08, 0, wh[1] + sp.tyreR * 0.8),
            back = Math.random() * dt; // spread along the frame's travel
          const x = p[0] - c.vx * back,
            z = p[2] - c.vz * back,
            side = wh[0] < 0 ? -1 : 1,
            kick = 0.5 + Math.random() * 1.1;
          const vx = c.vx * 0.22 + bx * (0.6 + Math.random()) + e[0] * side * kick + (Math.random() - 0.5) * 0.8,
            vz = c.vz * 0.22 + bz * (0.6 + Math.random()) + e[2] * side * kick + (Math.random() - 0.5) * 0.8;
          if (four && !tinted && k > 0.3)
            // curling up at the tyre itself, carried along: one sees which wheel it is
            puff(
              p[0] + e[0] * side * 0.05,
              0.1 + (ground ? p[1] : 0),
              p[2],
              c.vx * 0.86 + e[0] * side * 0.7 + bx,
              0.25 + Math.random() * 0.5,
              c.vz * 0.86 + e[2] * side * 0.7 + bz,
              0.38 + Math.random() * 0.2,
              0.14,
              0.85 + Math.random() * 0.4,
              (0.3 + 0.4 * k) * (1 - rain * 0.6),
              wet ? 1 : 0,
            );
          if (tinted)
            // thinner than the usual smoke, so that the colour stays a colour
            puff(
              x,
              0.22 + (ground ? p[1] : 0),
              z,
              vx,
              0.3 + Math.random() * 0.5,
              vz,
              0.7 + Math.random() * 0.3,
              0.24,
              0.85 + Math.random() * 0.35,
              wet ? 0.34 : 0.46,
              2 + tint,
            );
          else if (wet)
            puff(
              x,
              0.18 + (ground ? p[1] : 0),
              z,
              vx * 1.2,
              0.7 + Math.random(),
              vz * 1.2,
              0.65 + Math.random() * 0.4,
              0.22,
              1 + Math.random() * 0.5,
              0.2 * (0.4 + k),
              1,
            );
          else
            puff(
              x,
              0.2 + (ground ? p[1] : 0),
              z,
              vx,
              0.2 + Math.random() * 0.5,
              vz,
              1.25 + Math.random() * 0.55,
              0.24,
              1.05 + Math.random() * 0.55 + k * 0.3,
              (0.34 + 0.4 * k) * (1 - rain * 0.5),
              0,
            );
        }
      }
    } else c.acc = 0;
  }

  // ---------- ribbons ----------
  let ribV = 0,
    ribT = 0;
  const pts = new Float32Array((RPTS + 1) * 3);
  function ribbon(l, len, bright, own) {
    if (len < 0.3 || l.n < 1 || bright <= 0) return;
    let n = 1,
      run = 0;
    pts[0] = l.hx;
    pts[1] = l.hy;
    pts[2] = l.hz;
    for (let i = 1; i <= l.n && n < RPTS; i++) {
      const o = ((l.head + RPTS - i) % RPTS) * 3,
        q = (n - 1) * 3,
        d = Math.hypot(l.p[o] - pts[q], l.p[o + 1] - pts[q + 1], l.p[o + 2] - pts[q + 2]);
      if (d < 0.02) continue;
      const t = run + d > len ? (len - run) / d : 1;
      for (let a = 0; a < 3; a++) pts[n * 3 + a] = pts[q + a] + (l.p[o + a] - pts[q + a]) * t;
      run += d * t;
      n++;
      if (t < 1) break;
    }
    if (n < 2) return;
    let s = 0;
    const first = ribV;
    for (let i = 0; i < n; i++) {
      const o = i * 3,
        a = Math.max(0, i - 1) * 3,
        b = Math.min(n - 1, i + 1) * 3;
      if (i) s += Math.hypot(pts[o] - pts[o - 3], pts[o + 2] - pts[o - 1]);
      let dx = pts[a] - pts[b],
        dy = pts[a + 1] - pts[b + 1],
        dz = pts[a + 2] - pts[b + 2];
      const m = Math.hypot(dx, dy, dz) || 1;
      dx /= m;
      dy /= m;
      dz /= m;
      const u = Math.min(1, s / len),
        v = Math.floor(bright * Math.pow(1 - u, 2) * (1 + 0.5 * Math.max(0, 1 - s * 0.8)) * 100);
      for (let side = 0; side < 2; side++) {
        const q = ribV++ * 7;
        ribData[q] = pts[o];
        ribData[q + 1] = pts[o + 1];
        ribData[q + 2] = pts[o + 2];
        ribData[q + 3] = dx;
        ribData[q + 4] = dy;
        ribData[q + 5] = dz;
        ribData[q + 6] = v + own + (side ? 0.75 : 0.25);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const v = first + i * 2;
      ribIx[ribT++] = v;
      ribIx[ribT++] = v + 1;
      ribIx[ribT++] = v + 2;
      ribIx[ribT++] = v + 2;
      ribIx[ribT++] = v + 1;
      ribIx[ribT++] = v + 3;
    }
  }

  function update(dt, cam, t) {
    T += dt || 0;
    uT.value = T;
    ribV = ribT = 0;
    for (const c of cars.values()) {
      if (c.seen !== frameNo) {
        if (frameNo - c.seen === 2) {
          breakTrails(c);
          c.x = 1e9;
        }
        continue;
      }
      if (ribV < RV - RPTS * 4) for (const l of c.lamps) ribbon(l, c.len, c.bright, c.own || 0);
    }
    ribbons.visible = ribT > 0;
    ribG.setDrawRange(0, ribT);
    if (ribT) {
      ribBuf.clearUpdateRanges();
      ribBuf.addUpdateRange(0, ribV * 7);
      ribBuf.needsUpdate = true;
      ribG.index.needsUpdate = true;
    }
    for (let i = 0; i < 12; i++) {
      const o = i * 5;
      if (!flashes[o + 4]) continue;
      const age = (flashes[o + 3] += dt || 0),
        f = 1 - age / 0.16;
      if (f <= 0) {
        flashes[o + 4] = 0;
        continue;
      }
      const k = f * flashes[o + 4];
      addGlow(flashes[o], flashes[o + 1], flashes[o + 2], 0, 0, 0, 0, 0.9 * k + 0.2, 2.2 * k, 1.1 * k, 0.4 * k, 0);
      addGlow(flashes[o], 0.03 + low(flashes[o], flashes[o + 2]), flashes[o + 2], 2, 2.6, 0, 0, 2.6, 0.8 * k, 0.38 * k, 0.1 * k, 0);
    }
    glow.g.instanceCount = nGlow;
    glow.mesh.visible = nGlow > 0;
    if (nGlow) glow.buf.needsUpdate = true;
    nGlow = 0;
    if (bitLive) stepBits(dt || 0);
    smoke.mesh.visible = puffEnd > T;
    skids.visible = skidEnd > T;
    spills.step();
    if (marksDirty) writeMarks();
    for (let i = nTail; i < CARN; i++) uTailC.value[i].set(0, 0, 0);
    nTail = 0;
    frameNo++;
  }

  return {
    car,
    update,
    tails: { uTailP, uTailC },
    /** f(id, st, dt): hears of every car that comes through here */
    onCar(f) {
      splash = f;
    },
    /** f(x, z): height of the road, or nothing where it is level */
    setGround(f) {
      ground = f || null;
      uHill.value = f ? 1 : 0;
      if (markers.size) writeMarks();
    },
    sparks(pos, vel, n = 12) {
      const vx = vel?.x || 0,
        vy = vel?.y || 0,
        vz = vel?.z || 0,
        gy = low(pos.x, pos.z);
      n = Math.min(60, n);
      for (let i = 0; i < n; i++) {
        const k = 0.3 + Math.random() * 0.6;
        bit(
          pos.x,
          Math.max(0.05 + gy, pos.y),
          pos.z,
          vx * k + (Math.random() - 0.5) * 6,
          vy * k + Math.random() * 3.6 - 0.4,
          vz * k + (Math.random() - 0.5) * 6,
          0.25 + Math.random() * 0.65,
          0,
        );
      }
      flash(pos.x, Math.max(0.05 + gy, pos.y), pos.z, Math.min(1, 0.3 + n / 30));
      stepBits(0);
    },
    /** A puff from a damaged engine at p, in a car going (vx, vz). k: 0 pale and thin to 1 black and thick; a: how much of it (js/dents.js) */
    fume(p, vx, vz, k, a = 1) {
      const r = Math.random;
      puff(
        p.x,
        p.y,
        p.z,
        vx * 0.8 + r() * 0.8 - 0.4,
        1.5 + r() * 0.9,
        vz * 0.8 + r() * 0.8 - 0.4,
        1.2 + r() * 0.5 + k * 0.8,
        0.28 + 0.12 * k,
        1 + r() * 0.5 + k * 0.9,
        (0.38 + 0.42 * k) * a,
        k > 0.72 ? 7 : k > 0.33 ? 6 : 0, // black, grey, steam
      );
    },
    /** A lick of flame from a finished engine (js/dents.js) */
    flame(p, vx, vz, a = 1) {
      const r = Math.random; // (a puff is slowed by the air: a little faster than the car, and gone before it falls behind)
      puff(
        p.x,
        p.y,
        p.z,
        vx * 1.2 + r() * 0.6 - 0.3,
        1.7 + r() * 0.8,
        vz * 1.2 + r() * 0.6 - 0.3,
        0.16 + r() * 0.12,
        0.14 + r() * 0.08,
        0.26 + r() * 0.12,
        0.7 * a,
        8,
      );
    },
    /** Coolant blown out from under the nose */
    drip(p, vx, vz, oil = false) {
      const r = Math.random;
      puff(
        p.x,
        p.y,
        p.z,
        vx * 0.55 + r() * 0.8 - 0.4,
        0.1,
        vz * 0.55 + r() * 0.8 - 0.4,
        0.5 + r() * 0.3,
        0.1,
        0.45,
        oil ? 0.7 : 0.4,
        oil ? 7 : 1,
      );
    },
    spills,
    /** A tyre gives up: strips of rubber, and dust */
    burst(p, vx, vz) {
      const r = Math.random;
      for (let i = 0; i < 12; i++)
        bit(
          p.x,
          p.y + 0.1,
          p.z,
          vx * (0.5 + r() * 0.5) + r() * 5 - 2.5,
          1 + r() * 3.5,
          vz * (0.5 + r() * 0.5) + r() * 5 - 2.5,
          0.9 + r() * 0.9,
          1,
        );
      for (let i = 0; i < 3; i++) puff(p.x, p.y, p.z, vx * 0.5 + r() * 2 - 1, 0.5, vz * 0.5 + r() * 2 - 1, 0.7, 0.2, 1, 0.5, 2);
      stepBits(0);
    },
    /** A few sparks from a rim on the road. No flash: it goes on for as long as the car rolls */
    grind(p, vx, vz) {
      const r = Math.random,
        gy = low(p.x, p.z);
      for (let i = 0; i < 2; i++)
        bit(
          p.x,
          Math.max(0.05 + gy, p.y),
          p.z,
          vx * (0.4 + 0.3 * r()) + r() * 3 - 1.5,
          0.6 + r() * 2.2,
          vz * (0.4 + 0.3 * r()) + r() * 3 - 1.5,
          0.15 + r() * 0.35,
          0,
        );
      stepBits(0);
    },
    dust(pos, strength = 1) {
      const k = clamp(strength, 0.2, 2.5),
        gy = low(pos.x, pos.z);
      for (let i = 0; i < 9 * k; i++) {
        const a = Math.random() * 6.283,
          s = (1 + Math.random() * 3) * k;
        puff(
          pos.x + Math.cos(a) * 0.3,
          gy + Math.max(0.2, (pos.y - gy) * Math.random()),
          pos.z + Math.sin(a) * 0.3,
          Math.cos(a) * s,
          Math.random() * 1.2,
          Math.sin(a) * s,
          1 + Math.random() * 0.9,
          0.25,
          0.8 + Math.random() * 0.8 * k,
          0.5,
          2,
        );
      }
      for (let i = 0; i < 14 * k; i++) {
        const a = Math.random() * 6.283,
          s = 2 + Math.random() * 5;
        bit(pos.x, Math.max(0.3 + gy, pos.y), pos.z, Math.cos(a) * s, 1 + Math.random() * 4, Math.sin(a) * s, 1 + Math.random(), 1);
      }
      for (let i = 0; i < 8 * k; i++) {
        const a = Math.random() * 6.283,
          s = 3 + Math.random() * 6;
        bit(pos.x, Math.max(0.3 + gy, pos.y), pos.z, Math.cos(a) * s, Math.random() * 3, Math.sin(a) * s, 0.2 + Math.random() * 0.4, 0);
      }
      flash(pos.x, Math.max(0.3 + gy, pos.y), pos.z, Math.min(1, k));
      stepBits(0);
    },
    marker(id, { pos, a = 0, color, kind = 'race', on = true }) {
      let m = markers.get(id);
      const k = Math.max(0, KINDS.indexOf(kind)),
        col = colorOf(color);
      if (!m) {
        if (markers.size >= MARKS) return;
        markers.set(id, (m = { phase: (markers.size * 0.37) % 1, c: [0, 0, 0] }));
        marksDirty = true;
      }
      if (
        m.x !== pos.x ||
        m.z !== pos.z ||
        m.a !== a ||
        m.kind !== k ||
        m.on !== !!on ||
        m.c[0] !== col[0] ||
        m.c[1] !== col[1] ||
        m.c[2] !== col[2]
      ) {
        m.x = pos.x;
        m.z = pos.z;
        m.a = a;
        m.kind = k;
        m.on = !!on;
        m.c[0] = col[0];
        m.c[1] = col[1];
        m.c[2] = col[2];
        marksDirty = true;
      }
      if (marksDirty) writeMarks();
    },
    removeMarker(id) {
      if (markers.delete(id)) writeMarks();
    },
    clearMarkers() {
      markers.clear();
      writeMarks();
    },
    /** The world has been laid elsewhere under the car: smoke and tyre marks go with it. put(v) moves a point, turn is the angle */
    shift(put, turn) {
      const c = Math.cos(turn),
        n = Math.sin(turn),
        v = new THREE.Vector3(),
        go = (d, o) => {
          put(v.set(d[o], d[o + 1], d[o + 2]));
          d[o] = v.x;
          d[o + 1] = v.y;
          d[o + 2] = v.z;
        };
      for (let i = 0, d = smoke.data; i < d.length; i += smoke.stride) {
        if (!d[i + 7]) continue;
        go(d, i);
        const x = d[i + 4],
          z = d[i + 6];
        d[i + 4] = x * c - z * n;
        d[i + 6] = x * n + z * c;
      }
      smoke.buf.clearUpdateRanges?.();
      smoke.buf.needsUpdate = true;
      for (let i = 0; i < skidData.length; i += 6) if (skidData[i] || skidData[i + 2]) go(skidData, i);
      skidBuf.clearUpdateRanges();
      skidBuf.needsUpdate = true;
      spills.shift(go);
      cars.clear();
      bs.fill(0);
      bitLive = 0;
    },
    reset() {
      spills.reset();
      cars.clear();
      markers.clear();
      writeMarks();
      smoke.data.fill(0);
      smoke.buf.needsUpdate = true;
      puffEnd = 0;
      puffI = 0;
      skidData.fill(0);
      skidBuf.clearUpdateRanges();
      skidBuf.needsUpdate = true;
      skidN = skidI = 0;
      skidEnd = 0;
      skidG.setDrawRange(0, 0);
      bs.fill(0);
      bitLive = 0;
      flashes.fill(0);
      nGlow = nTail = 0;
      ribG.setDrawRange(0, 0);
      for (const m of [smoke.mesh, skids, ribbons, glow.mesh, bits.mesh]) m.visible = false;
    },
  };
}
