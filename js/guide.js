// The GPS upgrades from the garage: the way on the road itself, as a glowing line laid on the asphalt. Campaign only, and only when it is
// fitted (GAUGES of kind gps in career.js). The road line is blue and keeps to the lane; the racing line takes each bend the fastest way
// and turns yellow where to ease off and red where to brake, for the car as it is and the speed it is doing.
// Where it goes comes from the GPS (js/gps.js) or the event; the line and its speeds are worked out in js/racingline.js, and how it starts at the
// nose of the car and turns round with it in js/leadline.js.
import { THREE, U, GLSL, clamp } from './kit.js';
import { SWAP } from './net.js';
import { pace, advise, cornering, MARGIN, EASY, BIN } from './racingline.js';
import { createFollow } from './leadline.js';
import { courseLegs } from './gps.js';
import { accel } from './drive.js';

const LONG = 235, // metres drawn ahead of the car
  POINTS = 460, // of the line at most
  BINS = Math.ceil(LONG / BIN) + 4,
  RING = 64; // stretches whose colours are remembered: more than can be seen

/** kit: {scene, S, camp(), gps(), setLayer} */
export function createGuide({ scene, S, camp, gps, setLayer }) {
  let mesh = null,
    data = null,
    F = null, // the line from the nose on to the way (js/leadline.js)
    P = null, // the speeds of the way
    laid = null, // the piece of the way they are for
    phase = 0, // so that the marks stay where they are when more is laid
    spec = null,
    wet = 0,
    shown = 0,
    level = null; // what each stretch says now, eased: by its number on the way, round and round
  const want = new Uint8Array(BINS),
    // the speeds along the line drawn: those of the way, and slower where the car first turns round
    own = { hard: new Float32Array(BINS), easy: new Float32Array(BINS), bend: new Float32Array(BINS), brakes: 1, touch: 0, spins: null },
    car = { road: '', s: 0, lat: 0, psi: 0, v: 0 },
    set = { race: false, wide: false, forks: false },
    colours = new Float32Array(RING),
    marked = new Int32Array(RING), // which stretch each of them is for
    stats = {
      get charts() {
        return F?.charts || 0;
      },
      get lays() {
        return F?.lays || 0;
      },
    };

  function build() {
    const n = POINTS,
      g = new THREE.BufferGeometry(),
      buf = new THREE.InterleavedBuffer((data = new Float32Array(n * 2 * 9)), 9),
      ix = [];
    buf.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
    g.setAttribute('side', new THREE.InterleavedBufferAttribute(buf, 3, 3)); // to the right of the line, and which edge this is
    g.setAttribute('k', new THREE.InterleavedBufferAttribute(buf, 3, 6)); // metres along, what to do, how strong
    for (let i = 0; i + 1 < n; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
    g.setIndex(ix);
    mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        uniforms: { ...U },
        // wider with distance, so that it does not thin out to a flicker, and drawn a little nearer than the road it lies on
        vertexShader: `attribute vec3 side,k; varying vec3 vP,vK; varying float vS;
    void main(){ vec3 p=position; float d=length(p-cameraPosition); p.xz+=side.xy*side.z*(.3+.0016*d); vP=p; vK=k; vS=side.z; vec4 mv=viewMatrix*vec4(p,1.); d=length(mv.xyz); mv.xyz*=1.-min(.01+d*d*4e-6,.12)/max(d,1.); gl_Position=projectionMatrix*mv; }`,
        // arrows pointing the way; where it says brake they flatten into bars, so that it can be read without the colours too
        fragmentShader: `precision highp float; varying vec3 vP,vK; varying float vS; ${GLSL}
    void main(){ if(uMirror>.5||vK.z<.004) discard; float d=length(vP-cameraPosition),x=abs(vS),red=smoothstep(1.3,1.75,vK.y),yel=smoothstep(.3,.75,vK.y);
      float q=(vK.x+x*.85*(1.-red))/2.5,f=fract(q),w=clamp(fwidth(q)*1.2,.02,.5),mark=smoothstep(0.,w,f)*(1.-smoothstep(.56,.56+w,f)); mark=mix(mark,.56,smoothstep(45.,120.,d));
      float edge=1.-smoothstep(.72,1.,x); vec3 c=mix(mix(vec3(.05,.42,1.25),vec3(1.2,.72,.04),yel),vec3(1.35,.07,.04),red); c+=.16*mark*(1.-x)*vec3(.6,.8,1.)*(1.-yel);
      float a=edge*(.2+.8*mark)*vK.z*(1.-fogAmt(d,0.)*.85)*mist(d); gl_FragColor=vec4(c*a*.9,a*.62); }`,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 0.6;
    mesh.visible = false;
    mesh.buf = buf;
    setLayer(mesh, 1);
    scene.add(mesh);
  }

  /** The way to follow now: {key, d, legs()}, or null */
  function way() {
    const { cr } = camp();
    if (camp().school.on) return null; // a licence test shows its own way
    if (cr) return { key: cr.guide || cr, d: cr.along, legs: () => cr.legs }; // guide: a way that may be made again
    const c = camp().course;
    if (c) return { key: [c.di, c.s, c.dist].join(), d: clamp(c.gone, 0, c.dist), legs: () => courseLegs(c, 0, c.dist + 40) };
    const nav = gps().following;
    return nav ? { key: nav, d: nav.done, legs: () => nav.r.legs } : null;
  }
  function off() {
    hide();
    F?.clear();
    P = laid = level = null;
    shown = 0;
  }
  const hide = () => {
    if (mesh) mesh.visible = false;
  };
  /** Every frame of the campaign. live: driving, and not in a menu */
  function update(dt, live) {
    const K = camp(),
      fit = K.career.car?.gauge?.gps;
    if (!S.camp || !fit || K.house.blind || !['roam', 'grid', 'run', 'done'].includes(K.mode)) return off();
    if (S.photo) return hide();
    if (!live) return;
    F ||= createFollow(gps().turn, POINTS, LONG);
    const w = K.mode === 'done' ? null : way(),
      b = K.body;
    set.race = fit === 'race';
    set.wide = set.race && !!K.ev && K.ev.traffic === 0; // nobody comes the other way
    set.forks = K.free;
    car.road = S.road;
    car.s = b.s;
    car.lat = b.lat;
    car.psi = b.psi;
    car.v = b.speed;
    const was = F.C,
      led = (w || shown > 0) && F.update(w, set, car);
    if (w) F.turn.fed = led; // the card and the maps read the same turn
    if (F.C !== was) shown = 0;
    shown = clamp(shown + (led && w && F.far < 26 ? dt * 2.2 : -dt * 4), 0, 1);
    if (!w && !shown) F.clear();
    if (!led || !shown || !draw(b, dt)) hide();
  }
  /** The speeds along the line that is drawn, in stretches of the way: from is the one the nose is in, w0 its metres */
  function speeds(b, w0, from) {
    const Q = F.P,
      last = P.hard.length - 1;
    own.brakes = P.brakes;
    own.touch = P.touch;
    own.spins = P.spins;
    for (let q = 0; q < BINS; q++) {
      const i = Math.min(last, Math.max(0, from + q));
      own.hard[q] = P.hard[i];
      own.easy[q] = P.easy[i];
      own.bend[q] = P.bend[i];
    }
    if (!F.turn.on) return;
    // round first: as fast as the tyres take it, and braked for in time
    const end = Math.min(BINS - 1, Math.floor((w0 + Q.u[Math.min(Q.n - 1, Q.join)]) / BIN) - from),
      grip = MARGIN * cornering(b.spec, 8, wet);
    for (let q = 0; q <= end; q++) {
      own.hard[q] = own.easy[q] = 99;
      own.bend[q] = 0;
    }
    for (let i = 2; i < Q.join && i < Q.n; i++) {
      const q = Math.floor((w0 + Q.u[i]) / BIN) - from,
        k = Math.abs(Q.h[i] - Q.h[i - 2]) / Math.max(0.2, Q.u[i] - Q.u[i - 2]);
      if (q >= BINS || k <= 0.02) continue;
      own.hard[q] = own.easy[q] = Math.min(own.hard[q], Math.sqrt(grip / k));
      own.bend[q] = Math.max(own.bend[q], k);
    }
    for (let q = end; q >= 0; q--) {
      own.hard[q] = Math.min(own.hard[q], Math.sqrt(own.hard[q + 1] ** 2 + 2 * P.brakes * BIN));
      own.easy[q] = Math.min(own.easy[q], Math.sqrt(own.easy[q + 1] ** 2 + 2 * P.brakes * EASY * BIN));
    }
  }
  function draw(b, dt) {
    const { C, L } = F,
      Q = F.P,
      j = F.leg;
    if (Q.n < 2) return false;
    phase = (phase + F.moved) % 2500;
    const damp = Math.max(Math.round(S.rain * 4) / 4, camp()?.seasons.lineWet() || 0);
    if (!C.race) P = laid = level = null;
    else if (laid !== L || spec !== b.spec || wet !== damp) {
      P = pace(L, (spec = b.spec), (wet = damp));
      laid = L;
      level = null;
    }
    // the plan of the route laid over the world the car is in: only one district is there at a time.
    // Of the roads beyond a tunnel, only the half of it that is here too
    const { T } = C[j],
      cs = Math.cos(T.r),
      sn = Math.sin(T.r);
    let e = j,
      f = j;
    while (C[e].end && C[e].end !== 'gate') e++;
    while (f > 0 && C[f - 1].end !== 'gate') f--;
    const most = C[e].d + C[e].len + (C[e].end ? SWAP - 8 : 0),
      least = f ? C[f].d - (SWAP - 8) : -99,
      // metres along: those of the way, counted back from where the line joins it, so that marks and colours stay on the road
      z = Math.min(Q.n - 1, Q.join),
      zi = Math.min(L.n - 2, Math.floor(Q.m[z])),
      w0 = L.u[zi] + (L.u[zi + 1] - L.u[zi]) * Math.min(1, Q.m[z] - zi) - Q.u[z],
      from = Math.floor(w0 / BIN);
    if (!mesh) build();
    if (C.race) {
      speeds(b, w0, from);
      advise(own, v => accel(b.spec, v), b.speed, 0, want);
      const now = !level;
      level = colours;
      for (let q = 0; q < BINS; q++) {
        const i = (from + q) & (RING - 1);
        if (now || marked[i] !== from + q) ((marked[i] = from + q), (level[i] = want[q]));
        else level[i] += (want[q] - level[i]) * (1 - Math.exp(-dt * 9));
      }
    }
    const long = Q.u[Q.n - 1],
      soft = shown * shown * (3 - 2 * shown);
    let o = 0,
      n = 0;
    for (let i = 0; i < Q.n; i += i > Q.join && Q.u[i] > 50 && i + 2 < Q.n ? 2 : 1) {
      const m = Math.min(L.n - 2, Math.floor(Q.m[i])),
        k = Math.min(1, Q.m[i] - m),
        d = L.d[m] + (L.d[m + 1] - L.d[m]) * k;
      if (d < least) continue;
      if (d > most) break;
      const px = Q.x[i] - T.x,
        pz = Q.z[i] - T.z,
        a = Q.h[i] - T.r,
        // broader where it turns round: seen from behind the car, a line across the road would be a thread
        fat = F.turn.on && i < Q.join ? 1 + 0.9 * clamp((1 - Math.cos(Q.h[i] - L.h[m])) * 1.5, 0, 1) : 1,
        rx = Math.cos(a) * fat,
        rz = Math.sin(a) * fat,
        x = px * cs + pz * sn,
        y = L.y[m] + (L.y[m + 1] - L.y[m]) * k + 0.02,
        zz = -px * sn + pz * cs,
        w = w0 + Q.u[i],
        // full from the nose on, and out softly far ahead
        glow = soft * Math.min(1, 0.3 + Q.u[i], (long - Q.u[i]) / 60 + (long < LONG - 5 ? 0.4 : 0));
      let s = 0;
      if (C.race) {
        const q = Math.max(from, w / BIN - 0.5),
          c = Math.floor(q),
          s0 = level[c & (RING - 1)],
          s1 = c + 1 < from + BINS ? level[(c + 1) & (RING - 1)] : s0;
        s = s0 + (s1 - s0) * (q - c);
      }
      for (let e = -1; e < 2; e += 2) {
        data[o] = x;
        data[o + 1] = y - (T.y || 0);
        data[o + 2] = zz;
        data[o + 3] = rx;
        data[o + 4] = rz;
        data[o + 5] = e;
        data[o + 6] = w + phase + 2500;
        data[o + 7] = s;
        data[o + 8] = glow;
        o += 9;
      }
      n++;
    }
    mesh.buf.needsUpdate = true;
    mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    return (mesh.visible = n > 1);
  }
  return {
    update,
    off,
    hide,
    stats,
    /** For tests: the line as it is now */
    get now() {
      return { C: F?.C ?? null, L: F?.L ?? null, P, F, at: F?.at ?? 0, shown, want, level, mesh };
    },
  };
}

// ---------------------------------------------------------------- in the garage
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };
const W = 216,
  HIGH = 116,
  SKY = 44, // rows above the horizon
  LAP = 210; // metres until the little road repeats
const BLUE = ['#2f86ff', '#174a9c'],
  YELLOW = ['#ffc23a', '#99701a'],
  RED = ['#ff4136', '#96211c'];
/** A little road at night with the line as it would be: drawn in code, runs while it is on the page */
export function createGuideBench() {
  const el = document.createElement('div'),
    cv = document.createElement('canvas'),
    g = cv.getContext('2d');
  el.className = 'gg-bench gg-road';
  cv.width = W;
  cv.height = HIGH;
  cv.setAttribute('role', 'img');
  el.append(cv);
  let kind = 'map',
    going = false,
    last = 0,
    s = 66;
  const mod = a => ((a % LAP) + LAP) % LAP,
    hump = (x, a, b) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return Math.sin(t * Math.PI) ** 2;
    },
    bend = x => 0.034 * hump(mod(x), 100, 160) - 0.024 * hump(mod(x), 176, 208),
    // metres right of the middle
    line = x => (kind === 'race' ? -2.6 - 2.1 * hump(mod(x), 62, 116) + 2 * hump(mod(x), 104, 152) - 1.6 * hump(mod(x), 150, 206) : -2.4),
    says = x =>
      kind !== 'race'
        ? BLUE
        : mod(x) > 84 && mod(x) < 108
          ? RED
          : (mod(x) > 70 && mod(x) < 124) || (mod(x) > 176 && mod(x) < 192)
            ? YELLOW
            : BLUE;
  function draw() {
    const box = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    box(0, 0, W, SKY, '#171230');
    box(0, SKY - 14, W, 14, '#2a1b46');
    box(0, SKY - 5, W, 5, '#4a2857');
    const turn = bend(s + 20) * 900;
    for (let i = 0; i < 26; i++) {
      // the city on the horizon
      const x = ((((i * 37) % 260) - turn * 0.6 - s * 0.05) % 260) + (i % 2 ? 0 : 6),
        h = 8 + ((i * 53) % 21),
        at = ((x % 260) + 260) % 260;
      box(at - 20, SKY - h, 11, h, i % 3 ? '#0d0a1c' : '#120d26');
      for (let k = 0; k < 3; k++)
        if ((i * 7 + k * 5) % 4) box(at - 18 + k * 3, SKY - h + 3 + ((i + k) % 3) * 4, 1, 2, i % 2 ? '#ffb75a' : '#7fd3ff');
    }
    box(0, SKY, W, HIGH - SKY, '#0c0a16');
    // the road, from far away to the bumper, seen from behind the car on its line: where it goes comes from its bends
    const far = 90,
      own = line(s),
      xs = [];
    let a = 0,
      x = 0;
    for (let z = 0; z <= far; z++) {
      xs.push(x);
      a += bend(s + z);
      x += a;
    }
    for (let y = SKY + 1; y < HIGH; y++) {
      const z = 118 / (y - SKY) - 1.4,
        k = 118 / (z + 1.4) / 1.55; // pixels per metre
      if (z > far - 1) continue;
      const q = Math.max(0, z),
        i = Math.floor(q),
        mid = W / 2 + (xs[i] + (xs[i + 1] - xs[i]) * (q - i) - own) * k,
        d = s + z,
        lit = mod(d) % 26 < 9;
      box(mid - 7.4 * k, y, 14.8 * k, 1, lit ? '#2b2338' : '#211b2e');
      box(mid - 7.1 * k, y, Math.max(1, 0.25 * k), 1, '#8f8798');
      box(mid + 6.9 * k, y, Math.max(1, 0.25 * k), 1, '#8f8798');
      if (mod(d) % 10 < 5) box(mid - 0.1 * k, y, Math.max(1, 0.25 * k), 1, '#c08a3e');
      if (kind === 'map') continue;
      const c = says(d),
        w = Math.max(1.6, 0.85 * k),
        at = mid + line(d) * k;
      const flat = c === RED;
      for (let p = -w / 2; p < w / 2; p++) {
        const v = Math.abs(p) / (w / 2),
          f = (((d + (flat ? 0 : v * 1.4)) / 3.2) % 1) + 1;
        box(at + p, y, 1, 1, f % 1 < 0.58 || z > 30 ? c[0] : c[1]);
      }
    }
    // the car from behind
    const cx = W / 2,
      cy = HIGH - 25;
    box(cx - 15, cy + 18, 30, 4, '#07060d');
    box(cx - 10, cy, 20, 8, '#1b1730');
    box(cx - 8, cy + 2, 16, 5, '#3c4a72');
    box(cx - 14, cy + 7, 28, 11, '#d9d3de');
    box(cx - 14, cy + 14, 28, 4, '#8d8798');
    const stop = says(s + 2) === RED;
    box(cx - 13, cy + 9, 7, 3, stop ? '#ff5a4e' : '#a3202a');
    box(cx + 6, cy + 9, 7, 3, stop ? '#ff5a4e' : '#a3202a');
    box(cx - 4, cy + 11, 8, 3, '#f3efe2');
    box(cx - 13, cy + 18, 5, 4, '#0b0912');
    box(cx + 8, cy + 18, 5, 4, '#0b0912');
    // the minimap everybody has
    box(W - 47, 7, 40, 40, '#0a0612');
    box(W - 45, 9, 36, 36, '#171126');
    for (let z = -20; z < 44; z++) {
      const q = xs[Math.max(0, Math.min(far, z * 2))] || 0,
        u = W - 27 + clamp(q * 0.32, -17, 16);
      box(u - 1, 33 - z * 0.55, 3, 1, z < 0 ? '#3f7d74' : '#8ff5dc');
    }
    box(W - 29, 31, 5, 5, '#f7ead8');
  }
  const run = now => {
    if (!el.isConnected) return void (going = false);
    requestAnimationFrame(run);
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    s = mod(s + dt * (says(s + 2) === RED ? 13 : 21));
    draw();
  };
  return {
    el,
    show(k, name) {
      kind = k;
      const d = devicePixelRatio || 1,
        phone = innerHeight < 480 || innerWidth <= 620,
        size = Math.max(1, Math.floor((Math.min(phone ? innerWidth - 40 : 432, phone ? 260 : 432) / W) * d) / d);
      cv.style.width = W * size + 'px';
      cv.style.height = HIGH * size + 'px';
      cv.setAttribute('aria-label', 'Preview: ' + name);
      if (still.matches) s = 66;
      draw();
      if (going || still.matches) return;
      going = true;
      last = performance.now();
      requestAnimationFrame(run);
    },
  };
}
