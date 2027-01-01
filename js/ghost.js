// Ghost races: your best finished run of each timed event, driven again beside you by a see-through copy of the car.
// Or a gold one, at exactly the gold time (js/goldghost.js). The event card picks: your best, gold or none.
// Recording and playback only read the game. Nothing here may change it or draw on its random numbers.
// The top half is pure data (runs in Node, see tools/ghost.mjs); the car, the HUD number and the menu rows follow.
import { THREE, U, clamp, lean } from './kit.js';
import { ROADS, ROAD, DOWN, SWAP, exits, reproject } from './net.js';
import { eventById, eventLength, CAR_STATS } from './career.js';
import { modelOf } from './finds.js';
import { goldRun, refSpec, GOLD_CAR } from './goldghost.js';

/** Raise this whenever a change to the driving makes old runs unfair or wrong: ghosts that carry another number are ignored */
export const PHYSICS = 1;
export const RATE = 20; // samples a second held while driving
const KEY = 'mayonaka.ghosts',
  SWITCH = 'mayonaka.ghost',
  PICKS = 'mayonaka.ghost.pick', // which ghost, for the events where it was chosen
  LIMIT = 60000, // characters in storage, all events together
  MAX = 16384, // samples: more than 13 minutes
  GAP = 32, // at most this many samples between stored points (1.6 s)
  TOL = 0.3, // metres a stored run may stray from the recorded one
  TURN_TOL = 0.06, // and radians
  ALONG = 0.1, // units the numbers are stored in: metres along, metres across, heading
  ACROSS = 0.05,
  ANGLE = (2 * Math.PI) / 512,
  ROUND = 2 * Math.PI,
  JUMP = 1,
  BRAKE = 2,
  MOVED = 4; // another road
const wrap = a => a - Math.round(a / ROUND) * ROUND,
  lenOf = i => ROADS[i].len;

// ---------------------------------------------------------------- places on another road
const q = [0, 0, 0];
/** A place {s, lat, psi} on road `from`, counted on road `to` next to it: across a crossing downtown, or through a tunnel. Result in q. */
export function into(to, from, s, lat, psi) {
  q[0] = s;
  q[1] = lat;
  q[2] = psi;
  if (to === from) return q;
  const A = ROADS[to],
    B = ROADS[from];
  const ahead = exits(A.id, 1).includes(B.id) && s < B.len / 2,
    behind = !ahead && exits(A.id, -1).includes(B.id) && s > B.len / 2;
  if (ahead) q[0] = s + lenOf(to) - 2 * SWAP;
  else if (behind) q[0] = s - (lenOf(from) - 2 * SWAP);
  else if (A.di === DOWN && B.di === DOWN) {
    const p = reproject(B.id, A.id, s, lat);
    q[0] = p.s;
    q[1] = p.lat;
    q[2] = wrap(psi + p.turn);
  }
  return q;
}

// ---------------------------------------------------------------- recording
export class Recorder {
  constructor() {
    this.s = new Float32Array(MAX);
    this.lat = new Float32Array(MAX);
    this.psi = new Float32Array(MAX);
    this.road = new Uint8Array(MAX);
    this.flag = new Uint8Array(MAX);
    this.pt = new Float32Array(2048); // progress along the event: at which sample, and how far
    this.pv = new Float32Array(2048);
    // the car at the last call, and how fast each was changing. In typed arrays, so that nothing is made while driving
    this.was = new Float64Array(4); // t, s, lat, psi
    this.rate = new Float64Array(3); // s, lat, psi
    this.reset(false);
  }
  reset(roads) {
    this.roads = roads; // false on the loop, where s is metres driven and there is no road
    this.n = 0;
    this.np = 0;
    this.full = false;
    this.braking = 0;
    this.lroad = 0;
    this.mark = 0; // a jump or a change of road, waiting for the next sample
    this.was.fill(0);
    this.was[0] = -1;
    this.rate.fill(0);
  }
  push(s, lat, psi, road, flag) {
    if (this.n >= MAX) {
      this.full = true;
      return;
    }
    const n = this.n++;
    this.s[n] = s;
    this.lat[n] = lat;
    this.psi[n] = psi;
    this.road[n] = road;
    this.flag[n] = flag;
  }
  /** The car at event time t. Samples are taken on an even clock, between this call and the last. */
  add(t, s, lat, psi, road, brake, speed) {
    psi = wrap(psi);
    const was = this.was,
      t0 = was[0];
    if (t0 < 0) {
      this.braking = brake ? BRAKE : 0;
      this.push(s, lat, psi, road, this.braking);
    } else if (t > t0) {
      let s0 = was[1],
        lat0 = was[2],
        psi0 = was[3];
      if (this.roads && road !== this.lroad) {
        into(road, this.lroad, s0, lat0, psi0);
        s0 = q[0];
        lat0 = q[1];
        psi0 = q[2];
        this.mark |= MOVED;
      }
      // the car was put somewhere else (recover): never glide there
      const ds = s - s0,
        dl = lat - lat0,
        far = speed * (t - t0) + 1.5,
        jump = ds * ds + dl * dl > far * far,
        turn = wrap(psi - psi0),
        per = jump ? 0 : 1 / (t - t0);
      if (jump) this.mark |= JUMP;
      this.rate[0] = ds * per;
      this.rate[1] = dl * per;
      this.rate[2] = turn * per;
      while (!this.full && this.n <= t * RATE + 1e-4) {
        const due = this.n / RATE,
          k = clamp((due - t0) / (t - t0), 0, 1);
        if (this.n % 4 === 0) this.braking = brake ? BRAKE : 0; // lamps: five times a second
        // before a jump the car is where it was, and then where it now is
        if (!jump) this.push(s0 + ds * k, lat0 + dl * k, wrap(psi0 + turn * k), road, this.braking | this.mark);
        else if (due < t - 1e-4)
          this.push(this.s[this.n - 1], this.lat[this.n - 1], this.psi[this.n - 1], this.road[this.n - 1], this.braking);
        else this.push(s, lat, psi, road, this.braking | this.mark);
        if (!jump || due >= t - 1e-4) this.mark = 0;
      }
    } else return;
    was[0] = t;
    was[1] = s;
    was[2] = lat;
    was[3] = psi;
    this.lroad = road;
  }
  /** The run stops between two samples: one more, carried on a moment, so that the last metres are there too */
  close() {
    const was = this.was,
      r = this.rate,
      k = this.n / RATE - was[0];
    if (was[0] >= 0 && k > 1e-4 && k <= 1 / RATE)
      this.push(was[1] + r[0] * k, was[2] + r[1] * k, wrap(was[3] + r[2] * k), this.lroad, this.braking);
  }
  progress(v) {
    if (this.np >= this.pt.length) return;
    this.pt[this.np] = this.n - 1;
    this.pv[this.np++] = v;
  }
}

// ---------------------------------------------------------------- the stored run: points with a smooth curve through them
// Hermite, with the slope at each point taken from its neighbours (weighted for uneven spacing)
const curve = (v0, v1, v2, v3, u, h0, h, h2) => {
  const u2 = u * u,
    u3 = u2 * u,
    mid = (v2 - v1) / h,
    m1 = h0 ? (((v1 - v0) / h0) * h + mid * h0) / (h0 + h) : mid,
    m2 = h2 ? (mid * h2 + ((v3 - v2) / h2) * h) / (h + h2) : mid;
  return (2 * u3 - 3 * u2 + 1) * v1 + (u3 - 2 * u2 + u) * h * m1 + (3 * u2 - 2 * u3) * v2 + (u3 - u2) * h * m2;
};
/** K: {n, t, s, lat, psi, road, flag} with t in samples. Sets o.{s, lat, psi, road, brake} at time x (in samples). */
export function sample(K, x, o) {
  const { n, t } = K;
  let i = o.i | 0;
  if (i > n - 2 || t[i] > x) i = 0;
  while (i < n - 2 && t[i + 1] <= x) i++;
  o.i = i;
  const j = Math.min(i + 1, n - 1),
    h = t[j] - t[i] || 1,
    road = K.road[i],
    u = clamp((x - t[i]) / h, 0, 1);
  o.road = road;
  o.brake = K.flag[u < 1 ? i : j] & BRAKE ? 1 : 0;
  if (K.flag[j] & JUMP) {
    const k = u < 1 ? i : j;
    o.road = K.road[k];
    o.s = K.s[k];
    o.lat = K.lat[k];
    o.psi = K.psi[k];
    return o;
  }
  const before = i > 0 && !(K.flag[i] & JUMP) ? i - 1 : -1,
    after = j < n - 1 && !(K.flag[j + 1] & JUMP) ? j + 1 : -1;
  into(road, K.road[j], K.s[j], K.lat[j], K.psi[j]);
  const s1 = K.s[i],
    l1 = K.lat[i],
    p1 = K.psi[i],
    s2 = q[0],
    l2 = q[1],
    p2 = p1 + wrap(q[2] - p1);
  let s0 = 0,
    l0 = 0,
    p0 = 0,
    s3 = 0,
    l3 = 0,
    p3 = 0,
    h0 = 0,
    h2 = 0;
  if (before >= 0) {
    into(road, K.road[before], K.s[before], K.lat[before], K.psi[before]);
    s0 = q[0];
    l0 = q[1];
    p0 = p1 + wrap(q[2] - p1);
    h0 = t[i] - t[before];
  }
  if (after >= 0) {
    into(road, K.road[after], K.s[after], K.lat[after], K.psi[after]);
    s3 = q[0];
    l3 = q[1];
    p3 = p2 + wrap(q[2] - p2);
    h2 = t[after] - t[j];
  }
  o.s = curve(s0, s1, s2, s3, u, h0, h, h2);
  o.lat = curve(l0, l1, l2, l3, u, h0, h, h2);
  o.psi = curve(p0, p1, p2, p3, u, h0, h, h2);
  return o;
}

const knot = (rec, i, k, K) => {
  K.t[k] = i;
  K.s[k] = Math.round(rec.s[i] / ALONG) * ALONG;
  K.lat[k] = Math.round(rec.lat[i] / ACROSS) * ACROSS;
  K.psi[k] = wrap(Math.round(rec.psi[i] / ANGLE) * ANGLE);
  K.road[k] = rec.road[i];
  K.flag[k] = rec.flag[i] & (BRAKE | JUMP);
};
const points = n => ({
  n,
  t: new Int32Array(n),
  s: new Float64Array(n),
  lat: new Float64Array(n),
  psi: new Float64Array(n),
  road: new Uint8Array(n),
  flag: new Uint8Array(n),
});
/** The fewest points that stay within TOL of the recording: start wide, add where it strays, until nowhere does */
export function choose(rec) {
  const N = rec.n,
    keep = new Uint8Array(N),
    o = {};
  for (let i = 0; i < N; i += GAP) keep[i] = 1;
  keep[0] = keep[N - 1] = 1;
  for (let i = 1; i < N; i++)
    if (rec.flag[i] & (JUMP | MOVED)) keep[i] = keep[i - 1] = 1;
    else if ((rec.flag[i] ^ rec.flag[i - 1]) & BRAKE) keep[i] = 1; // the lamps hold until the next point
  for (;;) {
    let n = 0;
    for (let i = 0; i < N; i++) n += keep[i];
    const K = points(n);
    for (let i = 0, k = 0; i < N; i++) if (keep[i]) knot(rec, i, k++, K);
    let added = 0,
      worst = 1,
      at = -1;
    o.i = 0;
    for (let i = 0; i < N; i++) {
      if (keep[i]) {
        if (at >= 0) {
          keep[at] = 1;
          added++;
        }
        worst = 1;
        at = -1;
        continue;
      }
      sample(K, i, o);
      into(rec.road[i], o.road, o.s, o.lat, o.psi);
      const e = Math.max(Math.hypot(q[0] - rec.s[i], q[1] - rec.lat[i]) / TOL, Math.abs(wrap(q[2] - rec.psi[i])) / TURN_TOL);
      if (e > worst) {
        worst = e;
        at = i;
      }
    }
    if (!added) return K;
  }
}

// ---------------------------------------------------------------- packing into text: whole numbers, five bits a character
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const put = (out, v) => {
  for (; v >= 32; v = Math.floor(v / 32)) out.push(ABC[32 + (v % 32)]);
  out.push(ABC[v]);
};
const signed = (out, v) => put(out, v < 0 ? -2 * v - 1 : 2 * v);
function reader(text) {
  let i = 0;
  const get = () => {
    let v = 0,
      m = 1;
    for (let k = 0; k < 7; k++, m *= 32) {
      const c = ABC.indexOf(text[i++]);
      if (c < 0) break;
      v += (c % 32) * m;
      if (c < 32) return v;
    }
    throw new Error('bad ghost');
  };
  return {
    get,
    signed: () => {
      const v = get();
      return v % 2 ? -(v + 1) / 2 : v / 2;
    },
    get more() {
      return i < text.length;
    },
  };
}
/** A recording as text: the points and, in the city, a dot and progress against time (on the loop the points say it) */
export function pack(rec) {
  const K = choose(rec),
    out = [];
  let t = 0,
    s = 0,
    lat = 0,
    psi = 0,
    road = -1,
    vs = 0;
  for (let k = 0; k < K.n; k++) {
    const dt = K.t[k] - t,
      moved = K.road[k] !== road,
      flag = K.flag[k] | (moved ? MOVED : 0),
      S = Math.round(K.s[k] / ALONG),
      L = Math.round(K.lat[k] / ACROSS),
      P = Math.round(K.psi[k] / ANGLE),
      fresh = moved || flag & JUMP;
    put(out, dt * 8 + flag);
    if (moved) put(out, (road = K.road[k]));
    // along: how far off carrying on at the same speed would have been
    signed(out, fresh ? S : S - (s + Math.round(vs * dt)));
    signed(out, L - lat);
    signed(out, ((((P - psi + 256) % 512) + 512) % 512) - 256);
    vs = fresh || !dt ? 0 : (S - s) / dt;
    t = K.t[k];
    s = S;
    lat = L;
    psi = P;
  }
  out.push('.');
  let at = 0,
    v = 0,
    step = 0;
  for (let i = 0; i < rec.np; i++) {
    const T = rec.pt[i],
      V = Math.round(rec.pv[i]);
    put(out, T - at);
    signed(out, V - v - step);
    step = V - v;
    at = T;
    v = V;
  }
  return out.join('');
}
/** Text back into points and progress, or null if it is not a ghost */
export function unpack(text) {
  try {
    const [main, prog] = String(text).split('.'),
      a = reader(main),
      list = [];
    let t = 0,
      s = 0,
      lat = 0,
      psi = 0,
      road = -1,
      vs = 0;
    while (a.more) {
      const head = a.get(),
        dt = Math.floor(head / 8),
        flag = head % 8,
        moved = flag & MOVED;
      if (moved) road = a.get();
      if (road < 0 || road >= ROADS.length || list.length > MAX) return null;
      const fresh = moved || flag & JUMP,
        d = a.signed(),
        S = fresh ? d : s + Math.round(vs * dt) + d;
      lat += a.signed();
      psi += a.signed();
      vs = fresh || !dt ? 0 : (S - s) / dt;
      s = S;
      t += dt;
      list.push([t, S * ALONG, lat * ACROSS, wrap(psi * ANGLE), road, flag & (BRAKE | JUMP)]);
    }
    if (list.length < 2) return null;
    const K = points(list.length);
    list.forEach((p, k) => ([K.t[k], K.s[k], K.lat[k], K.psi[k], K.road[k], K.flag[k]] = p));
    const b = reader(prog || ''),
      pt = [],
      pv = [];
    let at = 0,
      v = 0,
      step = 0,
      top = 0;
    while (b.more) {
      at += b.get();
      step += b.signed();
      v += step;
      top = Math.max(top, v);
      pt.push(at / RATE);
      pv.push(top); // the furthest it had been by then
    }
    if (!pt.length) {
      // on the loop s is the metres driven
      const o = {};
      for (let x = RATE / 4; x < t + RATE / 4; x += RATE / 4) {
        const at = Math.min(x, t);
        top = Math.max(top, sample(K, at, o).s);
        pt.push(at / RATE);
        pv.push(top);
      }
    }
    K.pt = Float32Array.from(pt);
    K.pv = Float32Array.from(pv);
    return K;
  } catch {
    return null;
  }
}
/** When the ghost first got as far as v along the event, in seconds; -1 if it never did */
export function reached(K, v) {
  const { pt, pv } = K;
  if (!pv.length || v > pv[pv.length - 1]) return -1;
  let a = 0,
    b = pv.length - 1;
  while (a < b) {
    const m = (a + b) >> 1;
    if (pv[m] < v) a = m + 1;
    else b = m;
  }
  const t0 = a ? pt[a - 1] : 0,
    v0 = a ? pv[a - 1] : 0;
  return t0 + ((pt[a] - t0) * (v - v0)) / (pv[a] - v0 || 1);
}

// ---------------------------------------------------------------- storage: its own key, never the campaign save
let memory = null; // the switch, when storage is blocked
export function ghostsOn() {
  try {
    return (localStorage[SWITCH] ?? memory) !== '0';
  } catch {
    return memory !== '0';
  }
}
export function setGhosts(on) {
  memory = on ? '1' : '0';
  try {
    localStorage[SWITCH] = memory;
  } catch {}
}
function all() {
  try {
    const o = JSON.parse(localStorage[KEY]);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch {
    return {};
  }
}
/** The stored ghost of an event, if it still belongs to this game */
export function load(id) {
  const g = all()[id],
    e = eventById(id);
  if (!g || !e || g.p !== PHYSICS || g.n !== eventLength(e) || !(g.t > 0) || !Object.hasOwn(CAR_STATS, g.car) || typeof g.d !== 'string')
    return null;
  return g;
}
/** Keep a ghost, throwing out the oldest of the others when there are too many. False if it could not be kept. */
export function store(id, g) {
  const o = all();
  o[id] = g;
  const oldest = () =>
    Object.keys(o)
      .filter(k => k !== id)
      .sort((a, b) => (o[a]?.at || 0) - (o[b]?.at || 0))[0];
  for (;;) {
    const text = JSON.stringify(o);
    if (text.length <= LIMIT)
      try {
        localStorage[KEY] = text;
        return true;
      } catch {}
    const drop = oldest();
    if (!drop) return false;
    delete o[drop];
  }
}
export function clearGhosts() {
  chosen = {};
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(PICKS);
  } catch {}
}
let chosen = {}; // picks made while storage is blocked
function picks() {
  try {
    const o = JSON.parse(localStorage[PICKS]);
    if (o && typeof o === 'object' && !Array.isArray(o)) return { ...o, ...chosen };
  } catch {}
  return chosen;
}
/** Which ghost an event gets: 'own', 'gold' or 'off'. Off is the old switch, for every event. Otherwise what was chosen on the
 *  event's card, and if nothing was: your best once you have one, gold until then. */
export function choice(id) {
  if (!ghostsOn()) return 'off';
  const own = !!load(id);
  return picks()[id] === 'gold' || !own ? 'gold' : 'own';
}
export function setChoice(id, v) {
  setGhosts(v !== 'off');
  if (v === 'off') return;
  const o = { ...picks(), [id]: v };
  chosen = o;
  try {
    localStorage[PICKS] = JSON.stringify(o);
    chosen = {};
  } catch {}
}

// ---------------------------------------------------------------- the see-through car
const VERT = `attribute vec4 fx; varying vec3 vP,vN; varying float mode;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; mode=floor(fx.z+.5);
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `precision highp float; varying vec3 vP,vN; varying float mode; uniform float uMirror,uFade,uBrake; uniform vec3 uTint;
void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 N=normalize(vN);
  float rim=pow(1.-abs(dot(N,I/d)),2.); vec3 c=uTint*(.42+.3*max(N.y,0.)+1.5*rim); float a=.3+.55*rim;
  if(mode==11.||mode==12.){ c=vec3(1.,.16,.2)*(.7+1.6*uBrake); a=.75; }
  gl_FragColor=vec4(c,a*uFade*smoothstep(2.5,7.,d)); }`;
let paint = null; // one see-through material for every ghost, and the depth pass that hides its own insides
function materials() {
  if (paint) return paint;
  const see = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMirror: U.uMirror, uFade: { value: 1 }, uBrake: { value: 0 }, uTint: { value: new THREE.Vector3() } },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  const depth = new THREE.ShaderMaterial({
    transparent: true,
    colorWrite: false,
    uniforms: { uMirror: U.uMirror },
    vertexShader: VERT,
    fragmentShader: `precision highp float; varying vec3 vP,vN; uniform float uMirror; void main(){ if(uMirror>.5&&vP.y<.03) discard; gl_FragColor=vec4(0.); }`,
  });
  return (paint = { see, depth });
}
/** Three.js names every object with Math.random. Building the ghost must not move the game's own sequence on. */
let seed = 90001;
function quietly(f) {
  const real = Math.random;
  Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  try {
    return f();
  } finally {
    Math.random = real;
  }
}
/** The outside of a car in the ghost material: no shadow, no lamp beams or glow on the road */
export function ghostCar(E, id) {
  const h = E.buildCar(id, { detail: 'rival', spare: true }),
    { see, depth } = materials(),
    body = h.parts.body,
    meshes = [];
  for (const o of [...h.group.children]) if (o !== body && !o.isInstancedMesh) h.group.remove(o);
  const dress = () => {
    for (const o of [...body.children, ...h.group.children])
      if (o.isMesh && !o.userData.ghost) {
        o.userData.ghost = true;
        o.material = see;
        o.renderOrder = 31;
        const d = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, depth, o.count) : new THREE.Mesh(o.geometry, depth);
        if (o.isInstancedMesh) {
          d.instanceMatrix = o.instanceMatrix;
          d.frustumCulled = false;
        }
        d.userData.ghost = true;
        d.renderOrder = 30;
        o.parent.add(d);
        meshes.push([o, d]);
      }
  };
  dress();
  h.wear = ([p = 0, wheels = 0, wing = 0] = [], gold = false) => {
    h.setLook({ paint: p, wheels, wing, glow: 0 });
    dress(); // a wing may be new
    for (const [o, d] of meshes) {
      d.geometry = o.geometry;
      d.visible = o.visible;
    }
    // pale, with a breath of the car's own colour
    const c = new THREE.Color(h.paints[p % h.paints.length].hex);
    if (gold) see.uniforms.uTint.value.set(1.05, 0.7, 0.16);
    else see.uniforms.uTint.value.set(0.3 + c.r * 0.22, 0.62 + c.g * 0.14, 0.78 + c.b * 0.14);
    E.setLayer(h.group, 1);
  };
  h.group.visible = false;
  E.scene.add(h.group);
  return h;
}

// ---------------------------------------------------------------- in the game
const gapText = g => (Math.abs(g) < 0.005 ? '±0.00' : (g > 0 ? '+' : '−') + Math.abs(g).toFixed(2));
/** One per campaign. campaign.js calls begin, step, finish and clear. */
export class Ghost {
  constructor(camp) {
    this.camp = camp;
    this.rec = null;
    this.on = false; // recording
    this.run = null; // the ghost being played back
    this.car = null;
    this.pool = {};
    this.label = null; // the gap, for the HUD: {text, behind}
    this.at = { i: 0 };
    this.gold = false; // the ghost being played is the gold one
    this.golds = {};
  }
  get roads() {
    return !!this.camp.ev?.road;
  }
  begin() {
    this.clear();
    const c = this.camp,
      ev = c.ev;
    if (ev?.type !== 'time' || ev.cup || ev.hot || ev.rise || ev.grand) return; // (19 minutes are too long to keep)
    this.rec ||= new Recorder();
    this.rec.reset(this.roads);
    this.on = true;
    this.id = ev.id;
    this.best = 0;
    this.clock = 0;
    this.gapT = 0;
    this.far = 0;
    this.take(0);
    const g = load(ev.id),
      K = g && unpack(g.d);
    this.was = K ? g.t : 0; // one that cannot be read is replaced by the next finished run
    const pick = choice(ev.id);
    if (pick === 'off') return;
    // one that cannot be read gives way to the gold one
    this.gold = pick === 'gold' || !K;
    if (this.gold) {
      const gold = c.par[0],
        key = `${ev.id} ${c.cls} ${gold}`;
      this.run = this.golds[key] ||= goldRun(ev, gold, refSpec(c.cls));
      this.time = gold;
    } else {
      this.run = K;
      this.time = g.t;
    }
    this.at.i = 0;
    quietly(() => {
      const id = this.gold ? GOLD_CAR[ev.chapter] : modelOf(g.car); // a found car's ghost is its model
      this.car = this.pool[id] ||= ghostCar(c.E, id);
      this.car.wear(this.gold ? [] : g.look, this.gold);
    });
    this.px = this.pz = 0;
    this.pose(0);
  }
  clear() {
    this.on = false;
    this.run = null;
    this.gold = false;
    this.label = null;
    if (this.car) this.car.group.visible = false;
    this.car = null;
  }
  /** Note where the player's car is at event time t */
  take(t) {
    const c = this.camp,
      b = c.body,
      roads = this.rec.roads;
    this.rec.add(t, roads ? b.s : c.gone, b.lat, b.psi, roads ? ROADS.indexOf(ROAD[c.road]) : 0, c.E.S.brake, b.speed);
  }
  step(dt) {
    const c = this.camp;
    if (c.mode === 'run' && this.on) {
      this.clock = c.time;
      this.take(c.time);
      this.follow(dt);
    } else if (c.mode === 'done') this.clock += dt;
    if (this.run) this.pose(dt);
  }
  /** Progress along the event, and the gap at the same place: the city's is what is left of the shortest way */
  follow(dt) {
    const c = this.camp,
      city = this.roads;
    this.gapT -= dt;
    if (city ? c.leftT !== 0.25 : this.gapT > 0) return; // in the city, only when the route has just been worked out
    this.gapT = 0.25;
    const v = city ? c.dist - c.left : c.gone;
    if (city) this.rec.progress(v); // the loop needs none: its points are the metres driven
    this.far = Math.max(this.far, v);
    this.label = null;
    if (!this.run || c.time < 3 || v < 20 || (city && v < this.far - 150)) return; // just away, or lost
    const t = reached(this.run, v);
    if (t < 0) return;
    const g = c.time - t;
    if (Math.abs(g) < 60) this.label = { text: gapText(g), behind: g > 0, gold: this.gold };
  }
  pose(dt) {
    const c = this.camp,
      S = c.E.S,
      h = this.car;
    if (!h) return;
    const over = this.clock - this.time; // seconds since its run ended
    const o = sample(this.run, clamp(this.clock, 0, this.time) * RATE, this.at);
    let path = null,
      s = o.s,
      psi = o.psi;
    const lat = o.lat;
    if (!this.roads) {
      // metres driven, shown where that falls on the district now on screen, tunnels of the neighbours and all
      if (S.di < DOWN) {
        path = c.paths[S.di];
        s = c.local(c.g0 + o.s);
      }
    } else {
      const R = ROADS[o.road];
      if (R.di === S.di) path = R.di < DOWN ? c.paths[R.di] : R.path;
      else {
        // not in our world, unless it is in the other half of the tunnel we are in
        const mine = c.road,
          P = ROAD[mine];
        if (P.gated && (exits(mine, 1).includes(R.id) || exits(mine, -1).includes(R.id))) {
          into(ROADS.indexOf(P), o.road, o.s, o.lat, o.psi);
          s = q[0];
          path = S.di < DOWN ? c.paths[S.di] : P.path;
        }
      }
    }
    const g = h.group;
    g.visible = !!path && s >= 0 && s <= path.len && over < 1;
    if (!g.visible) return;
    const i = Math.min(path.pt.length - 2, Math.floor(s)),
      f = s - i,
      p = path.pt[i],
      n = path.pt[i + 1],
      a = p[2] + (n[2] - p[2]) * f;
    g.position.set(p[0] + (n[0] - p[0]) * f + Math.cos(a) * lat, path.y(s), p[1] + (n[1] - p[1]) * f + Math.sin(a) * lat);
    g.rotation.set(0, -a - psi, 0);
    lean(g, path, s, lat, psi); // up and down the mountain pass
    // wheel spin from how far it moved (it jumps when the district changes under it)
    const speed = dt > 0 ? Math.min(90, Math.hypot(g.position.x - this.px, g.position.z - this.pz) / dt) : 0;
    this.px = g.position.x;
    this.pz = g.position.z;
    h.update({ dt, speed, brake: o.brake });
    // fade where it would hide the road: over your own car, and a little where it is close
    const b = c.body,
      me = c.path.pt[Math.min(c.path.pt.length - 1, Math.max(0, Math.round(b.s)))],
      dx = g.position.x - (me[0] + Math.cos(me[2]) * b.lat),
      dz = g.position.z - (me[1] + Math.sin(me[2]) * b.lat),
      along = dx * Math.sin(me[2]) - dz * Math.cos(me[2]),
      across = dx * Math.cos(me[2]) + dz * Math.sin(me[2]),
      k = clamp((Math.hypot(along, across * 2.2) - 2) / 8, 0, 1);
    const u = paint.see.uniforms;
    u.uFade.value = k * k * (3 - 2 * k) * clamp(1 - over, 0, 1);
    u.uBrake.value = o.brake;
  }
  /** The event is over. Keeps the run if it is a new best; says how it compared, for the result card. */
  finish(finished) {
    if (!this.on) return null;
    this.on = false;
    const c = this.camp,
      time = c.time;
    if (!finished || !(time > 0)) return null;
    this.take(time);
    this.rec.close();
    this.label = null;
    const was = this.was,
      out = { was, time, saved: false };
    if (this.run && this.gold) out.gold = this.time;
    if (!eventById(this.id)) return out; // a race of js/rise-ui.js: no run is kept
    if (this.rec.full || (was && time >= was)) return out;
    const id = c.career.state.current,
      look = c.career.state.cars[id]?.look || {};
    out.saved = store(this.id, {
      p: PHYSICS,
      n: eventLength(eventById(this.id)),
      t: Math.round(time * 1000) / 1000,
      at: Date.now(),
      car: id,
      look: [look.paint | 0, look.wheels | 0, look.wing | 0],
      d: pack(this.rec),
    });
    return out;
  }
}

// ---------------------------------------------------------------- what the menus and the HUD show
const clock = t => {
  const c = Math.round(t * 100);
  return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`;
};
/** The line on the event card: which ghost to race. Null for events that have none. */
export function ghostRow(e, { h, button, career, sound, render }) {
  if (e.type !== 'time' || e.hot || e.grand) return null;
  const g = load(e.id),
    pick = choice(e.id),
    best = career.state.done[e.id]?.best,
    one = (v, label, name) =>
      button(
        label,
        () => {
          setChoice(e.id, v);
          sound('move');
          render();
        },
        { 'data-k': 'ghost-' + v, 'aria-pressed': String(pick === v), 'aria-label': name },
      );
  return h(
    'div',
    { class: 'cm-ghost' },
    h('span', {}, 'Ghost ', h('small', { lang: 'ja', text: '影' })),
    h(
      'div',
      { class: 'cm-ghosts', role: 'group', 'aria-label': 'Ghost car' },
      g ? one('own', 'Your best', 'Race your best run') : null,
      one('gold', ['Gold ', h('small', { lang: 'ja', text: '金' })], 'Race the gold ghost'),
      one('off', 'Off', 'No ghost car'),
    ),
    h('p', {
      class: pick === 'gold' ? 'gold' : '',
      text:
        pick === 'off'
          ? 'No ghost.'
          : pick === 'gold'
            ? `A gold car drives ${clock(career.par(e))}, the gold time.`
            : `Your car drives ${clock(g.t)}${!best || g.t <= best + 0.005 ? ', your best' : ''}.`,
    }),
  );
}
/** The lines on the result card */
export function ghostFact(r, h) {
  if (!r) return null;
  const line = (label, text, cls = '') => h('div', { class: cls }, h('dt', {}, label), h('dd', { text })),
    against = t => (r.time < t ? `Beaten by ${(t - r.time).toFixed(2)} s` : `${(r.time - t).toFixed(2)} s behind`),
    own = r.was || r.saved ? line(r.gold ? 'Your ghost' : 'Ghost', r.was ? against(r.was) : 'Saved for next time') : null;
  if (!r.gold) return own;
  return [line(['Gold ghost ', h('small', { lang: 'ja', text: '金' })], against(r.gold), 'cm-goldfact'), own].filter(Boolean);
}
/** The small number beside the time */
export function ghostHud(node, gap) {
  const text = !gap ? '' : gap.gold ? `Gold 金 ${gap.text}` : gap.text;
  if (node.textContent !== text) node.textContent = text;
  node.hidden = !text;
  node.classList.toggle('behind', !!gap?.behind);
  node.classList.toggle('gold', !!gap?.gold);
}
