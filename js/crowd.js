// Crowd nights: at some drift events people and parked cars line the street behind a steel rail. A clean slide close to them wins fans,
// with a cheer. They stand past the wall of the road, so nobody can ever be hit. One mesh of flat pixel figures with two pictures each,
// one mesh for the rail and the cars: built the first time an event wants them. `STANDS` and `Praise` are pure data and rules (Node too).
import { THREE, U, GLSL, Mesher, nightMaterial, rng, clamp } from './kit.js';
import { ROAD, RING, DOWN } from './net.js';
import { GARAGE } from './garageroad.js';

/** Where they stand: event: [{road, from, to, side (-1 left, 1 right of the road), out: metres from the wall to the rail, y, cars, there: the place itself has them}] */
const ROOF = [
    { road: 'garage', from: 868, to: 906, side: 1, out: 1.1 },
    { road: 'garage', from: 872, to: 900, side: -1, out: 1.1 },
  ],
  DECKS = [0, 2, 4].map(k => ({ road: 'garage', from: 84 + k * 150.8, to: 117 + k * 150.8, side: -1, out: 1.0, deck: k }));
export const STANDS = {
  drift2: [
    { road: 'roppongi', from: 800, to: 868, side: -1, out: 0.55, cars: true },
    { road: 'roppongi', from: 1010, to: 1078, side: 1, out: 0.55, cars: true },
    { road: 'roppongi', from: 1290, to: 1358, side: -1, out: 0.55, cars: true },
  ],
  city3: [
    { road: 'harumi', from: 120, to: 178, side: -1, out: 0.55, cars: true },
    { road: 'harumi', from: 360, to: 418, side: 1, out: 0.55, cars: true },
  ],
  shibuya2: [
    // the great crossing (js/shibuya.js): whoever waits there for the light is there on every night (js/districts/shibuya.js)
    { road: 'shibuya', from: 3403, to: 3475, side: -1, out: 0.55, there: true },
    { road: 'shibuya', from: 3403, to: 3475, side: 1, out: 0.55, there: true },
  ],
  climb2: [...DECKS, ...ROOF],
  tandem2: [...DECKS, ...ROOF],
  tandem4: [...DECKS, ...ROOF],
};
const REACH = 8; // metres from the rail at which nobody looks up any more

/** What the crowd makes of your driving. max: the most fans one go can win */
export class Praise {
  constructor(stands, max) {
    this.stands = stands;
    this.max = max;
    this.won = 0;
    this.heat = 0; // seconds of good sliding in front of the stand you are at
    this.at = null;
    this.quiet = 0;
  }
  /** car: {road, s, room: metres to the wall on each side [left, right], deg, v, hit}. Returns fans just won, or 0 */
  step(dt, car) {
    // (where people stand on both sides of the same stretch, `there`, it is the side you are on)
    const st =
      this.stands.find(
        q => q.road === car.road && car.s > q.from - 6 && car.s < q.to + 6 && (!q.there || q.side < 0 === car.room[0] < car.room[1]),
      ) || null;
    let fans = 0;
    if (car.hit) this.heat = 0; // a scrape is no clean slide
    const sliding = st && car.deg > 11 && car.v > 9 && !car.hit;
    if (sliding) {
      const near = clamp(1 - Math.max(0, car.room[st.side < 0 ? 0 : 1] - 0.8) / REACH, 0, 1);
      this.heat += dt * near * clamp(car.deg / 24, 0.4, 1.2);
      this.quiet = 0;
    } else this.quiet += dt;
    // paid when the slide is over or the stand is behind you
    if (this.heat > 0 && ((this.at && st !== this.at) || this.quiet > 0.5)) {
      if (this.heat > 0.35) {
        fans = Math.min(Math.round(this.max * 0.28 * Math.min(1.5, this.heat / 1.4)), this.max - this.won);
        this.won += fans;
      }
      this.heat = 0;
    }
    this.at = st;
    return fans;
  }
}
/** The most fans one go at this event can win from the crowd: a fifth of its reward, less once it has paid out in full */
export const most = (ev, done) => Math.round(ev.reward.fans * (done ? 0.08 : 0.2));

// ---------------------------------------------------------------- how they look
const W = 26, // 3.6 cm to a pixel
  H = 58,
  BODY = 48, // the rest is room for raised arms
  LOOKS = 14;
/** All figures in one texture: a column for each person, below standing, above with their arms up */
function picture() {
  const cv = document.createElement('canvas'),
    r = rng(808);
  cv.width = LOOKS * W;
  cv.height = 2 * H;
  const g = cv.getContext('2d');
  const coats = ['#c23a5c', '#2f6fb0', '#e0b13c', '#e9e2d6', '#4a3a78', '#2f8f78', '#d86a34', '#2a2c3a'],
    legs = ['#1c1d2a', '#31405e', '#4a3a34', '#22242c'],
    skin = ['#d8a07c', '#c98f6c', '#e2b08c'],
    hair = ['#17121a', '#2b1b1a', '#0f1018'];
  for (let i = 0; i < LOOKS; i++) {
    const coat = coats[i % coats.length],
      leg = legs[(r() * legs.length) | 0],
      sk = skin[(r() * 3) | 0],
      hr = hair[(r() * 3) | 0],
      long = i % 2 === 0,
      skirt = long && r() < 0.6,
      open = !long && r() < 0.6, // a jacket over a white shirt
      slim = long ? 1 : 0,
      band = r() < 0.35 ? '#f4efe4' : null;
    for (const up of [0, 1]) {
      const x = i * W,
        y = (up ? 0 : H) + H - BODY - up, // up on their toes
        p = (c, a, b, w, h) => ((g.fillStyle = c), g.fillRect(x + a, y + b, w, h)),
        dark = (a, b, w, h) => p('rgba(8,6,20,.3)', a, b, w, h);
      // legs, a gap between them, shoes
      if (skirt) {
        p(sk, 10, 33, 2, 13);
        p(sk, 14, 33, 2, 13);
        p(leg, 8 + slim, 25, 10 - 2 * slim, 3);
        p(leg, 8, 28, 10, 6);
        dark(14, 26, 4, 8);
      } else {
        p(leg, 9, 25, 8, 5);
        p(leg, 9, 30, 3, 16);
        p(leg, 14, 30, 3, 16);
        dark(14, 26, 3, 20);
      }
      p('#0d0c14', 8, 46, 4, 2);
      p('#0d0c14', 14, 46, 4, 2);
      // the coat: the wide shoulders of the decade, narrower at the waist
      p(coat, 7 + slim, 10, 12 - 2 * slim, 3);
      p(coat, 8 + slim, 13, 10 - 2 * slim, 13);
      if (open) p('#ece6da', 12, 10, 2, 13);
      if (band) p(band, 8 + slim, 16, 10 - 2 * slim, 2);
      dark(15, 11, 4 - slim, 15);
      // neck, face, hair
      p(sk, 12, 8, 2, 3);
      p(sk, 11, 2, 5, 7);
      dark(14, 3, 2, 6);
      p(hr, 10, 0, 6, 3);
      p(hr, 10, 2, 1, long ? 10 : 4);
      p(hr, 15, 1, 1, long ? 11 : 4);
      if (long) p(hr, 9, 2, 1, 8);
      if (up) {
        // arms over the head, each a little bent
        p(coat, 6 + slim, 4, 2, 8);
        p(coat, 5 + slim, -3, 2, 8);
        p(coat, 18 - slim, 4, 2, 8);
        p(coat, 19 - slim, -3, 2, 8);
        p(sk, 5 + slim, -6, 2, 3);
        p(sk, 19 - slim, -6, 2, 3);
      } else {
        p(coat, 6 + slim, 11, 2, 12);
        p(coat, 18 - slim, 11, 2, 12);
        dark(18 - slim, 11, 2, 12);
        p(sk, 6 + slim, 23, 2, 3);
        p(sk, 18 - slim, 23, 2, 3);
      }
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}
const CHEER = { value: 0 };
let paint = null;
const material = () => (paint ||= figures(CHEER));
/** The figures' material. cheer: {value: 0 to 1}, how much their arms are up. Also the night taxi's passenger (taxi-ui.js) */
export const figures = (cheer, lift = 0) =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, uMap: { value: picture() }, uCheer: cheer, uLift: { value: lift } },
    // each figure turns to the camera on its feet. Arms go up now and then, and all together when there is something to see
    vertexShader: `attribute vec4 who; uniform float uCheer; varying vec3 vP; varying vec2 vUv; varying float vK; ${GLSL}
    void main(){ vec3 to=cameraPosition-position; vec2 r=normalize(vec2(to.z,-to.x)+1e-4); float t=uTime*mix(1.1,5.2,uCheer)+who.w*7.; float up=step(mix(.93,.42,uCheer),fract(t*.5));
      float hop=up*uCheer*.12*abs(sin(t*3.1)); vec3 p=position+vec3(r.x*who.x,who.y+hop,r.y*who.x); vP=p; vK=fract(who.w*3.7);
      vUv=vec2((floor(who.z)+(who.x>0.?.98:.02))/${LOOKS}.,(who.y>.5?.495:.005)+up*.5); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vUv; varying float vK; uniform sampler2D uMap; uniform float uLift; ${GLSL}
    void main(){ if(uMirror>.5&&vP.y<.03) discard; vec4 t=texture2D(uMap,vUv); if(t.a<.5) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,N=normalize(vec3(V.x,.35,V.z)),sp;
      vec3 l=mix(uAmb[1],uAmb[0],.6)*(1.-.5*uTun)+vec3(.05,.045,.06)+lampLight(vP,N,V,0.,sp)+headLight(vP,N)*.7; l=l/(1.+.32*max(l.r,max(l.g,l.b)));
      vec3 c=t.rgb*(l*(.8+.4*vK)+uLift); float f=fogAmt(d,vP.y); gl_FragColor=vec4(mix(c,fogCol(-V),f),1.); }`,
    side: THREE.DoubleSide,
  });

/** One more of them on the lists, standing at p */
export function stood(P, B, I, p, r) {
  const tall = ((1.58 + r() * 0.24) * H) / BODY,
    wide = (tall * W) / H / 2,
    look = (r() * LOOKS) | 0,
    seed = r(),
    n = P.length / 3;
  for (const [x, y] of [
    [-wide, 0],
    [wide, 0],
    [wide, tall],
    [-wide, tall],
  ]) {
    P.push(p.x, p.y, p.z);
    B.push(x, y, look + 0.01, seed);
  }
  I.push(n, n + 1, n + 2, n, n + 2, n + 3);
}
/** All of them as one mesh. The material is the crowd's own and stays (also js/districts/shibuya.js: they cheer together) */
export function gathered(P, B, I) {
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('who', new THREE.Float32BufferAttribute(B, 4));
  G.setIndex(I);
  G.computeBoundingSphere();
  G.boundingSphere.radius += 3;
  material().userData.kept = true;
  return new THREE.Mesh(G, material());
}

const COLS = ['#c8c2d0', '#20232e', '#7a1c2a', '#28486a', '#b89a4a', '#e6e2dc', '#30463c'];
export class Crowd {
  constructor(camp) {
    this.camp = camp;
    this.sets = {};
    this.set = null;
    this.praise = null;
  }
  /** An event is being set up, behind the fade */
  begin(ev) {
    this.leave();
    const stands = STANDS[ev.id];
    if (!stands) return;
    this.praise = new Praise(stands, most(ev, this.camp.career.state.done[ev.id]?.medal === 'gold'));
    const key = stands === STANDS.tandem2 || stands === STANDS.tandem4 ? 'climb2' : ev.id; // the garage has the same people every time
    this.set = this.sets[key] ||= this.build(stands.filter(q => !q.there));
    CHEER.value = 0;
  }
  leave() {
    if (this.set) this.set.visible = false;
    this.set = this.praise = null;
  }
  build(stands) {
    const { camp } = this,
      group = new THREE.Group(),
      m = new Mesher(),
      r = rng(4242),
      P = [],
      B = [],
      I = [],
      w = new THREE.Vector3();
    for (const q of stands) {
      const R = ROAD[q.road],
        path = R.di < DOWN ? camp.paths[RING.indexOf(q.road)] : R.path,
        wall = s => (R.far || R.di === GARAGE ? R.half(s, q.side) : 7.75),
        kerb = R.di <= DOWN || R.far ? 0.16 : 0,
        floor = q.deck == null ? null : path.y((q.from + q.to) / 2) + 0.04,
        at = (s, out, y) => {
          path.pos(s, q.side * (wall(s) + out), 0, w);
          w.y = (floor ?? w.y + kerb) + y;
          return w;
        };
      // the rail: two steel bars on posts, with a cloth on it here and there
      m.at(new THREE.Matrix4());
      if (floor == null)
        for (let s = q.from; s < q.to; s += 2) {
          const a = y => at(s, q.out, y).toArray(),
            b = y => at(s + 2, q.out, y).toArray();
          m.set('#a9a6b8', 0.02, 0.45).bar(a(1.04), b(1.04), 0.07).bar(a(0.6), b(0.6), 0.05).bar(a(0), a(1.04), 0.06);
        }
      // the people, two or three deep and closer together at the front
      const rows = q.cars ? [0.55, 1.15] : [0.55, 1.2, 1.95];
      rows.forEach((d, k) => {
        for (let s = q.from + 0.5 + k * 0.4; s < q.to - 0.4; s += 0.62 + r() * (0.5 + k * 0.75)) {
          stood(P, B, I, at(s, q.out + d + r() * 0.3, 0), r);
        }
      });
      // and their cars behind them, side on to the street
      if (q.cars)
        for (let s = q.from + 4; s < q.to - 3; s += 6 + r() * 3.4) {
          at(s, q.out + 2.75, 0);
          m.at(path.frame(s, q.side * (wall(s) + q.out + 2.75), kerb, r() < 0.5 ? Math.PI : 0));
          lowCar(m, COLS[(r() * COLS.length) | 0], r);
        }
    }
    if (I.length) group.add(gathered(P, B, I));
    if (!m.empty) group.add(m.mesh(nightMaterial()));
    group.visible = false;
    camp.E.scene.add(group);
    return group;
  }
  step(dt) {
    const { camp, praise } = this;
    if (!praise) return;
    const b = camp.body,
      { S } = camp.E,
      di = ROAD[praise.stands[0].road].di;
    this.set.visible = S.di === di;
    if (camp.mode !== 'run') return void (CHEER.value += (0 - CHEER.value) * Math.min(1, dt * 2));
    const R = ROAD[camp.road],
      w = side => (R.far || R.di === GARAGE ? R.half(b.s, side) : 7.75),
      car = (this.car ||= { room: [0, 0] });
    car.road = camp.road;
    car.s = b.s;
    car.room[0] = w(-1) + b.lat - b.reach(0, -1);
    car.room[1] = w(1) - b.lat - b.reach(0, 1);
    car.deg = Math.abs(b.beta) * 57.3;
    car.v = b.u > 0 ? b.speed : 0;
    car.hit = !!b.hit && b.hit.v > 0.8;
    const fans = praise.step(dt, car),
      up = clamp(praise.heat / 0.9, 0, 1);
    if (fans > 0) {
      camp.career.state.fans += fans;
      camp.rewind.bank(0, fans); // taken back with the slide that won them
      camp.E.P.sfx?.('cheer', clamp(0.6 + fans / praise.max, 0.6, 1.3));
      camp.E.pop(`The crowd loves it  +${fans.toLocaleString('en')} fans`, 'cash');
      this.after = 2.2;
    }
    if (this.after > 0) this.after -= dt;
    const want = Math.max(up, this.after > 0 ? 1 : 0);
    CHEER.value += (want - CHEER.value) * Math.min(1, dt * (want > CHEER.value ? 6 : 1.5));
  }
}
/** A car parked behind the people: body, glass, wheels, lamps */
export function lowCar(m, col, r, long = 4.1 + r() * 0.6) {
  const low = 1.2 + r() * 0.18,
    w = 1.7,
    h = long / 2,
    a = -h * 0.28,
    b = h * 0.62,
    lower = [
      [-w / 2 + 0.04, 0.76, b],
      [w / 2 - 0.04, 0.76, b],
      [w / 2 - 0.04, 0.76, a - 0.5],
      [-w / 2 + 0.04, 0.76, a - 0.5],
    ],
    top = [
      [-w / 2 + 0.24, low, b - 0.55],
      [w / 2 - 0.24, low, b - 0.55],
      [w / 2 - 0.24, low, a + 0.15],
      [-w / 2 + 0.24, low, a + 0.15],
    ];
  m.set('#0b0a10').box(0, 0.14, 0, w - 0.1, 0.3, long - 0.3, 'd');
  m.set(col, 0.03, 0.75).box(0, 0.34, 0, w, 0.42, long, 'd');
  m.set('#0a0d16', 0, 0.9);
  for (let i = 0; i < 4; i++) m.quad(lower[i], lower[(i + 1) % 4], top[(i + 1) % 4], top[i]);
  m.set(col, 0.03, 0.75).quad(...top);
  m.set('#101016');
  for (const x of [-1, 1])
    for (const z of [-0.62, 0.6])
      m.push(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x * (w / 2 - 0.1), 0.31, z * h))
        .cyl(0, -0.11, 0, 0.31, 0.31, 0.22, 10)
        .pop();
  for (const x of [-0.62, 0.62]) {
    m.set('#7a1420', 0.25).box(x, 0.52, h, 0.34, 0.14, 0.04, 'd');
    m.set('#cfd2d8', 0.05, 0.6).box(x, 0.5, -h, 0.34, 0.14, 0.04, 'd');
  }
}
