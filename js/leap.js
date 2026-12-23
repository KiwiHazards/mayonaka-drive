// The bridge jump: the middle of the bay bridge is raised for a ship, and the way over is through the air.
// Numbers first (tools/fast.mjs runs them in Node), then the event, then what it looks like. Built when it starts, gone after it.
import { THREE, U, GLSL, Mesher, clamp, nightMaterial } from './kit.js';

const G = 12, // a little more than the real thing, or fast cars would fly for ever
  CURVE = 16, // metres over which the ramp bends up
  STEEP = 0.13;
export const LEAF = 44, // length of each raised half
  HIGH = STEEP * (LEAF - CURVE / 2);
/** Height and slope of a ramp x metres up from its foot */
const ramp = x => (x <= 0 ? 0 : x < CURVE ? (STEEP * x * x) / (2 * CURVE) : STEEP * (Math.min(x, LEAF) - CURVE / 2)),
  rise = x => (x <= 0 || x > LEAF ? 0 : x < CURVE ? (STEEP * x) / CURVE : STEEP);
/** ev: {lip: where the road ends, gap: metres of nothing}. Height of the road at s, or null over the gap */
export const ground = (ev, s) => (s <= ev.lip ? ramp(s - ev.lip + LEAF) : s < ev.lip + ev.gap ? null : ramp(ev.lip + ev.gap + LEAF - s));
export const slope = (ev, s) => (s <= ev.lip ? rise(s - ev.lip + LEAF) : s < ev.lip + ev.gap ? 0 : -rise(ev.lip + ev.gap + LEAF - s));

/** One car's flight. step() returns what happened: 'off', 'land', 'edge' (hit the far side too low), 'wet', or nothing */
export class Flight {
  constructor(ev) {
    this.ev = ev;
    this.z = this.vz = this.t = 0;
    this.air = this.lost = false;
    this.from = 0;
    this.flown = 0;
  }
  /** s: place along the road, v: speed along it. On the ground, call after the physics; in the air v only carries it on */
  step(dt, s, v) {
    const ev = this.ev;
    if (!this.air) {
      const h = ground(ev, s);
      if (h != null) {
        this.z = h;
        return;
      }
      if (v <= 0 || this.landed) return void (this.z = 0);
      this.air = true;
      this.from = ev.lip;
      this.vz = v * STEEP;
      this.z = HIGH;
      this.t = 0;
      return 'off';
    }
    this.t += dt;
    this.vz -= G * dt;
    this.z += this.vz * dt;
    if (this.lost) return;
    const h = ground(ev, s);
    if (h == null) {
      if (this.z < -4) {
        this.lost = true;
        return 'wet';
      }
      return;
    }
    if (this.z > h) return;
    if (h - this.z > 0.9) {
      this.lost = true;
      return 'edge';
    }
    this.air = false;
    this.landed = true;
    this.drop = Math.max(0, -this.vz + v * slope(ev, s)); // how hard it comes down on this slope
    this.z = h;
    this.flown = s - this.from;
    return 'land';
  }
}
/** Metres flown at this speed, 0 when it does not reach the other side */
export function reach(ev, v) {
  const f = new Flight(ev);
  let s = ev.lip + 0.01;
  for (let i = 0; i < 1200; i++) {
    const what = f.step(1 / 120, s, v);
    if (what === 'land') return f.flown;
    if (f.lost) return 0;
    s += v / 120;
  }
  return 0;
}

/** The event in the game. C: the campaign */
export class Leap {
  constructor(C, ev) {
    this.C = C;
    this.ev = ev;
    this.f = new Flight(ev);
    this.nose = 0;
    this.look = build(C, ev);
    this.look.at(C.E.S.di);
  }
  grid() {
    return null;
  }
  go() {}
  input(dt, i, env) {
    env.slope = slope(this.ev, this.C.body.s);
    return i;
  }
  /** In the air nothing touches the road: the car goes on as it was, and turns to its way slowly. True when it has moved the car itself */
  fly(dt) {
    if (!this.f.air) return false;
    const b = this.C.body,
      vs = b.along(),
      vl = b.across();
    b.hit = null;
    b.shifted = false;
    b.s += vs * dt;
    b.lat = clamp(b.lat + vl * dt, -6, 6);
    b.psi *= Math.exp(-dt * 0.8);
    b.r *= Math.exp(-dt * 2);
    b.setRoad(vs, vl * Math.exp(-dt));
    b.slip = b.lock = 0;
    b.ax = 0;
    b.burning = 0;
    b.thr = 0;
    b.rpm += (Math.min(b.spec.redline * 0.96, b.rpm + 900) - b.rpm) * (1 - Math.exp(-dt * 4));
    return true;
  }
  after(dt) {
    const { C, ev, f } = this,
      { S, rig, P, fx } = C.E,
      b = C.body,
      v = b.along(),
      what = f.step(dt, b.s, v);
    if (what === 'off') P.whoosh?.(0, 1);
    if (what === 'land') {
      const k = clamp(f.drop / 9, 0.25, 1);
      C.score = Math.round(f.flown);
      b.setRoad(v * (1 - 0.06 * k), b.across() * 0.4);
      rig.shake = Math.max(rig.shake, 0.16 + 0.26 * k);
      P.sfx?.('hit', 0.4 + 0.5 * k);
      const m = C.E.hero().group.matrixWorld;
      for (const x of [-0.7, 0.7]) {
        const at = new THREE.Vector3(x, 0.15, 1.4).applyMatrix4(m);
        fx.dust(at, 0.6 + 0.4 * k);
        fx.sparks(at, new THREE.Vector3(0, 2, 0), 10);
      }
      C.E.pop(`${C.score} m through the air`, 'good');
    }
    if (what === 'edge') {
      b.setRoad(-3, 0);
      f.vz = Math.min(f.vz, -2);
      rig.shake = 0.5;
      P.sfx?.('hit', 1);
    }
    if (what === 'edge' || what === 'wet') C.end(false, 'Into the bay');
    if (f.lost && f.z < -7) f.z = -7;
    if (f.landed && C.mode === 'run' && b.s > ev.lip + ev.gap + LEAF + 30) C.end(true);
    // for the picture
    const nose = f.air ? Math.atan2(f.vz * 0.7, Math.max(8, v)) : Math.atan(slope(ev, b.s) * Math.cos(b.psi));
    this.nose += (nose - this.nose) * (1 - Math.exp(-dt * (f.air ? 3 : 14)));
    S.air = f.z;
    S.nose = this.nose;
    const over = ground(ev, b.s);
    S.under = f.air ? (over == null ? 99 : f.z - over) : 0; // how far below the car its shadow falls; 99: nowhere
    // slow while it matters most, never for somebody who asked for less motion
    const slow = f.air && !f.lost && !C.E.calm ? 0.32 : 1;
    C.pace += (slow - C.pace) * (1 - Math.exp((-dt / Math.max(0.3, C.pace)) * (slow < 1 ? 9 : 5)));
    if (C.pace > 0.995) C.pace = 1;
  }
  end() {
    const { S } = this.C.E;
    S.air = S.nose = S.under = 0;
    this.C.pace = 1;
    this.look.free();
  }
  hud() {
    return null;
  }
}

// ---------------------------------------------------------------- the picture
const HALF = 7.62, // to the parapets
  DEEP = 9,
  WATER = 42;
let steel;
/** The road surface is one flat sheet, so the gap is a picture laid over it: for each pixel the look goes on down to the steel sides
 *  of the opening or to the bay below, whichever comes first. o, x, z: a corner-free frame of the gap (middle of the edge, right, ahead) */
const gapMaterial = (o, x, z, gap) =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, uO: { value: o }, uX: { value: x }, uZ: { value: z }, uGap: { value: gap } },
    vertexShader:
      'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; varying vec3 vP; uniform vec3 uO,uX,uZ; uniform float uGap; ${GLSL}
  void main(){ if(uMirror>.5) discard; vec3 I=normalize(vP-cameraPosition),q=vP-uO; float px=dot(q,uX),pz=dot(q,uZ),dx=dot(I,uX),dz=dot(I,uZ),dy=min(I.y,-.004);
    float tx=((dx>0.?${HALF}:-${HALF})-px)/(abs(dx)<1e-4?1e-4:dx),tz=((dz>0.?uGap:0.)-pz)/(abs(dz)<1e-4?1e-4:dz),t=min(tx,tz),y=-t*dy; vec3 c;
    if(y<${DEEP}.){ float r=y*.62,f=fract(r),u=tx<tz?pz+dz*t:px+dx*t; c=mix(vec3(.075,.085,.13),vec3(.03,.034,.06),step(.5,f))*(1.-y/${DEEP}.*.75); c*=.75+.25*step(.08,fract(u*.4)); c+=vec3(.5,.06,.03)*exp(-y*2.2)*.35; }
    else { vec2 p=vP.xz+I.xz*(${WATER}./-dy); float a=vnoise(p*.5+vec2(uTime*.35,uTime*.2)),b=vnoise(p*2.1-vec2(uTime*.6,uTime*.3)),s=smoothstep(.62,.95,a*.6+b*.5); c=vec3(.006,.017,.042)+vec3(.02,.06,.11)*a+vec3(.5,.62,.6)*s*.22; }
    gl_FragColor=vec4(c,1.); }`,
  });

function build(C, ev) {
  const { scene } = C.E,
    path = C.paths[ev.di],
    group = new THREE.Group(),
    lipB = ev.lip + ev.gap;
  steel ||= nightMaterial();
  const at = (s, x, y) => {
    const p = path.pos(s, x, y);
    return [p.x, p.y, p.z];
  };
  const add = (m, mat) => {
    const x = m.mesh(mat);
    x.layers.set(1);
    x.frustumCulled = false;
    group.add(x);
  };
  // the two raised halves: deck, sides, stripes and lamps
  const m = new Mesher(),
    N = 22;
  for (const [foot, way] of [
    [ev.lip - LEAF, 1],
    [lipB + LEAF, -1],
  ]) {
    const S = x => foot + way * x,
      // corners named for somebody driving along s, so faces look the right way on both halves
      deck = (a, b, l, r, up = 0) => {
        const [p, q] = way > 0 ? [a, b] : [b, a];
        m.quad(at(S(p), l, ramp(p) + up), at(S(p), r, ramp(p) + up), at(S(q), r, ramp(q) + up), at(S(q), l, ramp(q) + up));
      };
    for (let i = 0; i < N; i++) {
      const a = 0.4 + (i / N) * (LEAF - 0.4),
        b = 0.4 + ((i + 1) / N) * (LEAF - 0.4);
      m.set(i % 2 ? '#2b2a36' : '#302f3c', 0, 0.45);
      deck(a, b, -HALF, HALF, 0.02);
      m.set('#d9d3c6', 0.2, 0.2);
      if (i % 3) for (const l of [-3.75, 3.75]) deck(a, b, l - 0.07, l + 0.07, 0.035);
      m.set('#ffb03a', 0.5, 0.2);
      for (const l of [-0.14, 0.14]) deck(a, b, l - 0.05, l + 0.05, 0.035);
      for (const e of [-1, 1]) {
        // a low rail along each edge, and its lit line
        m.set('#8f99ad', 0.16, 0.2);
        deck(a, b, e * HALF - 0.16, e * HALF + 0.16, 0.5);
        m.set('#a8ffe0', 1.6);
        deck(a, b, e * HALF - 0.05, e * HALF + 0.05, 0.53);
        const [p, q] = way * e > 0 ? [b, a] : [a, b],
          x = e * (HALF - 0.16);
        m.set('#6a7288', 0.1, 0.2);
        m.quad(at(S(p), x, ramp(p)), at(S(q), x, ramp(q)), at(S(q), x, ramp(q) + 0.5), at(S(p), x, ramp(p) + 0.5));
      }
    }
    // chevrons towards the edge, on the way up only
    if (way > 0)
      for (let k = 0; k < 4; k++) {
        const x = LEAF - 22 + k * 5;
        m.set('#ffb03a', 1.5);
        for (const e of [-1, 1])
          for (let j = 0; j < 5; j++)
            deck(x + 1.6 - j * 0.32, x + 2.5 - j * 0.32, e > 0 ? j * 0.5 : -(j + 1) * 0.5, e > 0 ? (j + 1) * 0.5 : -j * 0.5, 0.05);
      }
    // the end that hangs over the water: striped, with a row of steady red lamps
    const e0 = S(LEAF),
      face = (l, r, y0, y1) =>
        way > 0
          ? m.quad(at(e0, r, y0), at(e0, l, y0), at(e0, l, y1), at(e0, r, y1))
          : m.quad(at(e0, l, y0), at(e0, r, y0), at(e0, r, y1), at(e0, l, y1));
    m.set('#3c4052', 0.1, 0.2);
    face(-HALF, HALF, -1, HIGH - 0.7);
    for (let i = 0; i < 16; i++) {
      const w = (2 * HALF) / 16;
      m.set(i % 2 ? '#e8e0d4' : '#e02818', i % 2 ? 0.4 : 0.8, 0.2);
      face(-HALF + i * w, -HALF + (i + 1) * w, HIGH - 0.7, HIGH);
    }
    for (const x of [-HALF, -HALF / 2, 0, HALF / 2, HALF]) {
      m.set('#ff3020', 4).at(path.frame(e0 - way * 0.2, x, HIGH - 0.32));
      m.box(0, 0, 0, 0.2, 0.2, 0.5, '');
      m.at(new THREE.Matrix4());
    }
  }
  add(m, steel);
  // the gap itself. The bridge is straight here
  const o = path.pos(ev.lip, 0, 0),
    z = path.pos(lipB, 0, 0).sub(o).normalize(),
    x = path.pos(ev.lip, 1, 0).sub(o).normalize(),
    y = 0.06; // over the paint on the road
  add(new Mesher().quad(at(ev.lip, -HALF, y), at(ev.lip, HALF, y), at(lipB, HALF, y), at(lipB, -HALF, y)), gapMaterial(o, x, z, ev.gap));
  scene.add(group);
  return {
    /** All districts share one place in the world: it shows only in its own */
    at: di => (group.visible = di === ev.di),
    free() {
      group.removeFromParent();
      for (const x of group.children) {
        x.geometry.dispose();
        if (x.material !== steel) x.material.dispose();
      }
    },
  };
}
