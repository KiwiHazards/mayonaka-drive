// The fan club in the game (`camp.fanclub`): the groups at the kerb and their banner, what is counted for the request and the
// sponsor, the card and line on the road, the page and its lines in Records. Rules and data: fanclub.js. Styles: fanclub.css.
import { THREE, U, GLSL, Mesher, nightMaterial, glowMaterial, clamp, lin } from './kit.js';
import { stickMaterial } from './fanhouse.js';
import { ROAD, DOWN } from './net.js';
import { figures, stood } from './crowd.js';
import { perches } from './finds.js';
import { aside } from './seasons.js';
import { PAINTS } from './fleet.js';
import { recordOf, groupOf } from './carlist.js';
import * as rules from './rules.js';
import { today } from './nightly.js';
import { tokens } from './proto.js';
import * as F from './fanclub.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = t => mk('span', { lang: 'ja', textContent: t });
const num = v => Math.round(v).toLocaleString('en-US');
const yen = v => '¥' + num(v);
const NEAR = 30, // metres along the road: the horn reaches them
  SLIDE = 16,
  SEEN = 280; // further than this nothing of a group is drawn
const ROW = 40,
  WIDE = 192;

// ---------------------------------------------------------------- how a group looks
/** One canvas for all banners, a row each, painted again only when the car's colour or the gold changes */
function bannerSheet() {
  const cv = mk('canvas', { width: WIDE, height: ROW * F.BANNERS.length }),
    t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  let last = '';
  return {
    texture: t,
    paint(hex, gold) {
      if (last === hex + gold) return;
      last = hex + gold;
      const g = cv.getContext('2d'),
        [r, gr, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)),
        light = 0.3 * r + 0.59 * gr + 0.11 * b > 140,
        ink = light ? '#1a1028' : gold ? '#ffd86a' : '#fff6e4',
        trim = gold ? '#ffc640' : light ? '#c81e50' : '#ffffff';
      F.BANNERS.forEach((text, i) => {
        const y = i * ROW;
        g.fillStyle = hex;
        g.fillRect(0, y, WIDE, ROW);
        g.fillStyle = 'rgba(10,4,24,.28)'; // folds in the cloth
        for (let x = 14; x < WIDE; x += 37) g.fillRect(x, y, 5, ROW);
        g.fillStyle = trim;
        g.fillRect(3, y + 3, WIDE - 6, 2);
        g.fillRect(3, y + ROW - 5, WIDE - 6, 2);
        g.font = '24px DotGothic16, monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(12,6,26,.7)';
        g.fillText(text, WIDE / 2 + 2, y + ROW / 2 + 3);
        g.fillStyle = ink;
        g.fillText(text, WIDE / 2, y + ROW / 2 + 1);
        g.fillStyle = trim;
        for (const x of [14, WIDE - 14]) {
          g.fillRect(x - 1, y + 14, 3, 13);
          g.fillRect(x - 6, y + 19, 13, 3);
        }
      });
      t.needsUpdate = true;
    },
  };
}
const cloth = map =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, uMap: { value: map } },
    vertexShader: `varying vec3 vP; varying vec2 vUv; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    // lit from within, so that it reads from far off: fog takes only some of it
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vUv; uniform sampler2D uMap; ${GLSL}
    void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 c=texture2D(uMap,vUv).rgb*1.3;
      float f=fogAmt(d,vP.y)*.5; gl_FragColor=vec4(mix(c,fogCol(I/d),f),1.); }`,
    side: THREE.DoubleSide,
  });

/** Phones going off as you come near: a small white star now and then. uNear 0 to 1 */
const flashMaterial = near =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uNear: near },
    vertexShader: `attribute vec3 corner; uniform float uTime, uNear; varying vec2 vUv; varying float vA;
    void main(){ float t=fract(uTime*.6+corner.z*7.31); vA=uNear*max(0.,1.-t/.09);
      vec4 mv=viewMatrix*vec4(position,1.); mv.xy+=corner.xy*(.2+.35*vA)*step(.001,vA); vUv=corner.xy; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vA;
    void main(){ float d=length(vUv), star=max(0.,1.-abs(vUv.x*vUv.y)*28.-d*.9); float a=(max(0.,1.-d*2.6)*2.6+star*star)*vA;
      gl_FragColor=vec4(vec3(.85,.93,1.)*a*1.8,1.); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/** The sparks that go up when they have seen you. uAge in seconds */
const SPARKS = 90,
  SPARK_LIFE = 1.7;
const sparkMaterial = age =>
  new THREE.ShaderMaterial({
    uniforms: { uAge: age },
    vertexShader: `attribute vec3 corner, aDir, aCol; uniform float uAge; varying vec2 vUv; varying vec3 vC;
    void main(){ float t=uAge*(.8+.4*corner.z); vec3 p=position+aDir*(1.-exp(-2.4*t))*.9-vec3(0.,t*t*.75,0.);
      float a=max(0.,1.-uAge/1.7)*(.6+.4*sin(t*23.+corner.z*40.));
      vec4 mv=viewMatrix*vec4(p,1.); mv.xy+=corner.xy*.17*(1.-uAge*.3); vUv=corner.xy; vC=aCol*a; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vC;
    void main(){ float a=max(0.,1.-(abs(vUv.x)+abs(vUv.y))); gl_FragColor=vec4(vC*a*4.,1.); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/** A neon heart over each group, and a thread of light under it. It grows with distance, so that it reads from 150 m */
const heartMaterial = (tint, cheer) =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCol: { value: new THREE.Color(tint) }, uCheer: cheer },
    vertexShader: `attribute vec3 corner; uniform float uTime; varying vec2 vUv; varying float vShaft;
    void main(){ vec4 mv=viewMatrix*vec4(position,1.); float d=length(mv.xyz), s=clamp(d*.045,.55,6.);
      vShaft=step(.5,corner.z); vUv=corner.xy;
      if(vShaft<.5){ mv.xyz+=(viewMatrix*vec4(0.,s*.55+sin(uTime*2.)*.08,0.,0.)).xyz; mv.xy+=corner.xy*s; }
      else { mv.xyz+=(viewMatrix*vec4(0.,corner.y*1.2-1.2,0.,0.)).xyz; mv.x+=corner.x*max(.05,d*.0035); }
      gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vShaft; uniform vec3 uCol; uniform float uCheer;
    void main(){ if(vShaft>.5){ float a=max(0.,1.-abs(vUv.x))*(1.-abs(vUv.y)); gl_FragColor=vec4(uCol*a*1.6,1.); return; }
      vec2 p=vUv*1.5; p.y-=-.05; float x=abs(p.x), y=p.y+.55; vec2 q=vec2(x,y); float h;
      if(q.y+q.x>1.) h=length(q-vec2(.25,.75))-.3536; else { float m=max(q.x+q.y,0.)*.5; h=sqrt(min(dot(q-vec2(0.,1.),q-vec2(0.,1.)),dot(q-m,q-m)))*sign(q.x-q.y); }
      float tube=1.-smoothstep(.05,.11,abs(h)), halo=exp(-abs(h)*7.)*.55, fill=step(h,0.)*.3;
      float edge=max(0.,1.-dot(vUv,vUv));
      gl_FragColor=vec4((mix(uCol,vec3(1.),.1)*tube*2.2+uCol*(halo+fill*1.4))*(1.+uCheer*.6)*smoothstep(0.,.35,edge),1.); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/** Quads that turn to the camera: a centre for each, and the corner in xy with a chance number in z */
function cards(centres, extra = []) {
  const P = [],
    C = [],
    I = [],
    more = extra.map(() => []);
  centres.forEach(([p, seed], i) => {
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      P.push(p.x, p.y, p.z);
      C.push(x, y, seed);
      extra.forEach((e, k) => more[k].push(...e[1][i]));
    }
    const n = i * 4;
    I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('corner', new THREE.Float32BufferAttribute(C, 3));
  extra.forEach(([name], k) => g.setAttribute(name, new THREE.Float32BufferAttribute(more[k], 3)));
  g.setIndex(I);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 3;
  return g;
}

/** The car's colour as light: a dark paint is lifted until it glows */
export function lightOf(hex) {
  const c = new THREE.Color(hex),
    h = c.getHSL({}, THREE.SRGBColorSpace);
  if (h.l >= 0.45) return hex;
  c.setHSL(h.s < 0.2 ? 0.93 : h.h, Math.max(0.8, h.s), 0.55, THREE.SRGBColorSpace);
  return '#' + c.getHexString(THREE.SRGBColorSpace);
}

/** g: {spot, size, banner}; path: its road's line; tint: the banner's colour. Everything in world places, so nothing ever moves.
 *  No lamp of its own: the pool on the wet road and the halo are painted light. */
function build(g, path, kit, tint, gold) {
  const { spot, size } = g,
    side = Math.sign(spot.lat),
    r = F.seeded('group ' + spot.id),
    at = (ds, lat, y) => {
      const p = path.pos(spot.s + ds, side * lat, 0, new THREE.Vector3());
      p.y += (lat > 7.8 ? 0.16 : 0) + y;
      return p;
    },
    here = at(0, 9, 0),
    fwd = at(1, 9, 0).sub(here).setY(0).normalize(),
    road = at(0, 8, 0)
      .sub(at(0, 9, 0))
      .setY(0)
      .normalize(),
    // what is held up is turned to the driver coming
    N = road
      .clone()
      .multiplyScalar(0.6)
      .addScaledVector(fwd, 0.8 * side)
      .normalize(),
    T = new THREE.Vector3(N.z, 0, -N.x),
    m = new Mesher(),
    glow = new Mesher(),
    off = (p, t, y, n = 0) =>
      p
        .clone()
        .addScaledVector(T, t)
        .addScaledVector(N, n)
        .setY(p.y + y)
        .toArray(),
    face = (mesher, p, w, h, y, n = 0) =>
      mesher.quad(off(p, -w / 2, y - h / 2, n), off(p, w / 2, y - h / 2, n), off(p, w / 2, y + h / 2, n), off(p, -w / 2, y + h / 2, n));
  const P = [],
    B = [],
    I = [],
    phones = [],
    sticks = { p: [], a: [], s: [], c: [], i: [] },
    colours = [tint, '#ff3a90', '#30d8ff', '#ffc040'].map(lin);
  for (let i = 0; i < size; i++) {
    const front = i < Math.ceil(size / 2),
      n = front ? Math.ceil(size / 2) : Math.floor(size / 2),
      k = front ? i : i - Math.ceil(size / 2),
      ds = (k - (n - 1) / 2) * 1.05 + (r() - 0.5) * 0.2,
      p = at(ds, (front ? 8.45 : 9.3) + r() * 0.2, 0);
    stood(P, B, I, p, r);
    if (i % 2 === 0) {
      // a phone held up to catch you as you come
      m.set('#15121c', 0, 0.4);
      face(m, p, 0.2, 0.14, 1.55, 0.2);
      m.set('#f4f8ff', 2.4);
      face(m, p, 0.16, 0.105, 1.55, 0.215);
      glow.set('#cfe4ff', 0.34, 0, 1);
      face(glow, p, 0.85, 0.65, 1.55, 0.23);
      phones.push([new THREE.Vector3(...off(p, 0, 1.6, 0.26)), r()]);
    }
    // glow sticks, one or two each
    const c = colours[(r() * colours.length) | 0];
    for (const hand of i % 2 ? [-1, 1] : [r() < 0.5 ? -1 : 1]) {
      const q = sticks.p.length / 3,
        seed = r();
      for (const [cx, cy] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        sticks.p.push(p.x, p.y, p.z);
        sticks.a.push(cx, cy, hand * 0.42, i % 2 ? 1.75 : 1.45);
        sticks.s.push(seed);
        sticks.c.push(...c);
      }
      sticks.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
  }
  // the banner on two poles behind them, over their heads, framed in neon tube
  const back = at(0, 9.9, 0),
    W = 5,
    H = (W * ROW) / WIDE,
    TOP = 3.35,
    neon = gold ? '#ffc640' : tint;
  m.set('#b8b4c4', 0.1, 0.6);
  for (const t of [-W / 2 - 0.08, W / 2 + 0.08]) m.bar(off(back, t, -0.1), off(back, t, TOP + 0.1), 0.05);
  m.set(neon, 2.8);
  for (const y of [TOP + 0.07, TOP - H - 0.07]) m.bar(off(back, -W / 2 - 0.08, y), off(back, W / 2 + 0.08, y), 0.032, 6);
  for (const t of [-W / 2 - 0.08, W / 2 + 0.08]) m.bar(off(back, t, TOP - H - 0.07), off(back, t, TOP + 0.07), 0.032, 6);
  glow.set(neon, 0.5, 0, 1);
  face(glow, back, W * 1.8, 4.4, TOP - H / 2, -0.06);
  glow.set(neon, 0.36, 0, 1);
  face(glow, back, W * 1.15, 1.5, TOP - H / 2, 0.12);
  const geo = new THREE.BufferGeometry(),
    v1 = 1 - g.banner / F.BANNERS.length,
    v0 = v1 - 1 / F.BANNERS.length;
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [off(back, -W / 2, TOP - H), off(back, W / 2, TOP - H), off(back, W / 2, TOP), off(back, -W / 2, TOP)].flat(),
      3,
    ),
  );
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 1, v1, 0, v1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeBoundingSphere();
  // two beams standing up behind the banner, seen from far down the street
  for (const [t, col] of [
    [-W / 2 - 0.35, neon],
    [W / 2 + 0.35, '#ff3a90'],
  ]) {
    const foot = at(0, 10.1, 0),
      lean = t * 0.35;
    m.set('#141018', 0, 0.6).box(...off(foot, t, 0), 0.24, 0.16, 0.24, '');
    for (const [w, k] of [
      [0.85, 0.5],
      [0.3, 1.1],
    ]) {
      glow
        .set(col, k, 0, 0)
        .quad(off(foot, t - 0.08, 0.2), off(foot, t + 0.08, 0.2), off(foot, t + lean + w, 14), off(foot, t + lean - w, 14), [0, 1, 1, 0]);
    }
  }
  // paper lanterns at both ends
  for (const e of [-1, 1]) {
    const lamp = at(e * (size * 0.27 + 1.15), 8.6, 0),
      q = lamp.toArray();
    m.set('#1a1018', 0).cyl(q[0], q[1], q[2], 0.17, 0.17, 0.07, 10);
    m.set('#ff5a36', 1.3)
      .cyl(q[0], q[1] + 0.07, q[2], 0.19, 0.24, 0.24, 12, false)
      .cyl(q[0], q[1] + 0.31, q[2], 0.24, 0.19, 0.24, 12, false);
    m.set('#ffd08a', 2.2).cyl(q[0], q[1] + 0.26, q[2], 0.245, 0.245, 0.1, 12, false);
    m.set('#1a1018', 0).cyl(q[0], q[1] + 0.55, q[2], 0.16, 0.14, 0.08, 10);
    glow.set('#ff7a40', 0.5, 0, 1);
    face(glow, lamp, 1.7, 1.5, 0.35);
  }
  // the warm pool: on the pavement, and spilling over the kerb on to the wet road
  const pool = (colour, k, from, to, reach, y) => {
    glow.set(colour, k, 0, 1);
    const a = at(-reach, from, y).toArray(),
      b = at(reach, from, y).toArray(),
      c = at(reach, to, y).toArray(),
      d = at(-reach, to, y).toArray();
    side < 0 ? glow.quad(a, b, c, d) : glow.quad(d, c, b, a);
  };
  pool('#ffb060', 0.85, 7.9, 11.6, size * 0.35 + 2.6, 0.035);
  pool('#ffa050', 0.5, 2, 7.6, size * 0.5 + 4.5, 0.045);
  pool(neon, 0.34, 3, 7.6, size * 0.3 + 2, 0.055);

  const people = new THREE.BufferGeometry();
  people.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  people.setAttribute('who', new THREE.Float32BufferAttribute(B, 4));
  people.setIndex(I);
  people.computeBoundingSphere();
  people.boundingSphere.radius += 3;
  const held = new THREE.BufferGeometry();
  held.setAttribute('position', new THREE.Float32BufferAttribute(sticks.p, 3));
  held.setAttribute('aStick', new THREE.Float32BufferAttribute(sticks.a, 4));
  held.setAttribute('aSeed', new THREE.Float32BufferAttribute(sticks.s, 1));
  held.setAttribute('aCol', new THREE.Float32BufferAttribute(sticks.c, 3));
  held.setIndex(sticks.i);
  held.computeBoundingSphere();
  held.boundingSphere.radius += 3;

  const burst = [],
    dirs = [],
    cols = [];
  for (let i = 0; i < SPARKS; i++) {
    const a = r() * 6.2832,
      up = 0.4 + r() * 1.6,
      out = 1 + r() * 3;
    burst.push([at((r() - 0.5) * 2, 8.8, 2), r()]);
    dirs.push([Math.cos(a) * out, up, Math.sin(a) * out]);
    cols.push(colours[i % colours.length]);
  }

  const cheer = { value: 0 },
    near = { value: 0 },
    age = { value: 99 },
    sway = { value: 0.3 };
  const own = [
    new THREE.ShaderMaterial({
      uniforms: { ...kit.figure.uniforms, uCheer: cheer },
      vertexShader: kit.figure.vertexShader,
      fragmentShader: kit.figure.fragmentShader,
      side: THREE.DoubleSide,
    }),
    stickMaterial({ time: U.uTime, sway, scale: { value: 1.8 } }),
    flashMaterial(near),
    sparkMaterial(age),
    heartMaterial(gold ? '#ffc640' : '#ff3a90', cheer),
  ];
  const group = new THREE.Group(),
    folk = new THREE.Mesh(people, own[0]),
    waved = new THREE.Mesh(held, own[1]),
    flashes = new THREE.Mesh(cards(phones), own[2]),
    sparks = new THREE.Mesh(
      cards(burst, [
        ['aDir', dirs],
        ['aCol', cols],
      ]),
      own[3],
    ),
    light = glow.mesh(kit.glow),
    top = at(0, 7.4, 6),
    mark = new THREE.Mesh(
      cards([
        [top, 0],
        [top, 1],
      ]),
      own[4],
    );
  mark.geometry.boundingSphere.radius += 10;
  mark.renderOrder = 11;
  light.renderOrder = 10;
  waved.renderOrder = flashes.renderOrder = sparks.renderOrder = 12;
  sparks.visible = false;
  group.add(folk, m.mesh(kit.solid), new THREE.Mesh(geo, kit.cloth), light, waved, flashes, sparks, mark);
  group.visible = false;
  return { group, own, cheer, near, age, sway, sparks, here, up: 0 };
}

// ---------------------------------------------------------------- in the game
/** E: what the campaign has from main.js; camp: the Campaign */
export function createFanclub(E, camp) {
  const state = () => camp.career.state;
  let kit = null,
    list = [], // tonight's groups
    listKey = '',
    built = {},
    visits = {}, // by place: what the car is doing there
    knocks = 0, // in this event
    battle = null,
    line = null,
    shown = null, // the card or line up now: {left}
    queue = [],
    wait = 4,
    hinted = null;

  const pathOf = road => (ROAD[road].di < DOWN ? camp.paths[ROAD[road].di] : ROAD[road].path);
  function hide() {
    for (const k in built) built[k].group.visible = false;
    if (line) line.hidden = true;
  }
  /** A card: {head, title, text, small, secs} */
  function say(card) {
    queue.push(card);
  }
  function show(c) {
    if (!line) {
      line = mk('div', { id: 'fanline', hidden: true });
      line.setAttribute('role', 'status');
      E.stage.append(line);
    }
    line.className = c.title ? 'fc-big' : '';
    line.replaceChildren(
      ...[
        mk('b', {}, c.head, c.jp ? jp(c.jp) : null),
        c.title ? mk('strong', { textContent: c.title }) : null,
        c.text ? mk('span', { textContent: c.text }) : null,
        c.small ? mk('small', { textContent: c.small }) : null,
      ].filter(Boolean),
    );
    line.hidden = false;
    shown = { left: c.secs || 4, card: c };
  }
  /** The groups out tonight, and whoever has asked for you */
  function tonight() {
    const day = today(),
      level = F.levelOf(state().fans);
    F.night(state(), day);
    const q = state().fanclub?.req,
      key = `${day} ${level} ${q?.at || ''}`;
    if (key === listKey) return;
    listKey = key;
    list = F.groupsOf(day, level, q?.at);
    for (const k in built) built[k].group.visible = false;
    // walkers on Roppongi's pavement step round them
    for (const g of list)
      if (g.spot.road === 'roppongi' && !perches.some(p => p[0] === g.spot.s)) perches.push([g.spot.s, Math.sign(g.spot.lat)]);
  }
  /** Built once, the first time they are near */
  function groupFor(g, tint, gold) {
    const key = `${g.size} ${g.banner} ${tint} ${gold}`;
    let b = built[g.spot.id];
    if (b?.key === key) return b;
    if (b) drop(g.spot.id);
    return aside(() => {
      if (!kit) {
        const figure = figures({ value: 0 }, 0.5);
        const sheet = bannerSheet();
        kit = { figure, sheet, cloth: cloth(sheet.texture), solid: nightMaterial({ own: true }), glow: glowMaterial({ own: true }) };
      }
      b = built[g.spot.id] = build(g, pathOf(g.spot.road), kit, tint, gold);
      b.key = key;
      E.scene.add(b.group);
      return b;
    });
  }
  function drop(id) {
    const b = built[id];
    E.scene.remove(b.group);
    b.group.children.forEach(o => o.geometry.dispose());
    b.own.forEach(x => x.dispose());
    delete built[id];
  }
  function paid(out, q) {
    if (!out) return;
    E.sfx?.('bank');
    say({
      head: 'Your fan is delighted ',
      jp: 'ありがとう',
      text: `+${yen(out.cash)} and ${num(out.fans)} fans`,
      small: F.needs(q),
      secs: 5,
    });
    camp.save();
  }
  function note(what, a) {
    const q = state().fanclub?.req;
    if (!q) return;
    paid(
      F.note(state(), what, a, cash => rules.pay(cash, camp.career.payPct('road'))),
      q,
    );
  }
  /** A group has seen you: it cheers, and the first time tonight there are fans */
  function cheer(g, how) {
    const b = built[g.spot.id];
    if (b) {
      b.up = 4;
      b.age.value = 0; // sparks go up
    }
    E.P.sfx?.('cheer', how === 'slide' ? 1 : 0.7);
    const fans = F.greet(state(), today(), g.spot.id, how);
    if (!fans) return;
    camp.rewind.bank(0, fans);
    E.pop(`${how === 'slide' ? 'They saw that slide' : 'They heard you'}  +${num(fans)} fans`, 'cash');
    camp.save();
  }
  /** The card for a level reached, and a fan's request */
  function news() {
    const s = state();
    if (F.news(s)) {
      const was = s.fanclub?.seen || 0,
        n = F.told(s),
        L = F.LEVELS[n - 1];
      camp.save();
      E.sfx?.('chime');
      say({
        head: n - was > 1 ? 'Your fan club has grown ' : 'Fan club ',
        jp: 'ファンクラブ',
        title: `Level ${n}: ${L.name} ${L.jp}`,
        text: L.brings,
        small: 'The page is under Records.',
        secs: 9,
      });
      return;
    }
    if (camp.body.speed < 8) return;
    const groups = ['new', 'used', 'import'].filter(g => Object.keys(s.cars).some(id => recordOf(id) && groupOf(id).id === g)),
      q = F.ask(s, today(), { chapter: camp.career.chapter(), groups });
    if (!q) return;
    camp.save();
    const pay = F.requestPay(q.c, F.levelOf(s.fans));
    say({
      head: 'A fan asks ',
      jp: 'お願い',
      text: `“${F.asks(q)}”`,
      small: `${F.needs(q)}. +${yen(rules.pay(pay.cash, camp.career.payPct('road')))} and ${num(pay.fans)} fans`,
      secs: 10,
    });
  }
  /** What the car does at each group on this road */
  function visit(dt) {
    const b = camp.body,
      road = camp.road,
      deg = Math.abs(b.beta) * 57.3;
    for (const g of list) {
      const p = g.spot,
        ds = p.road === road ? b.s - p.s : 1e9;
      if (Math.abs(ds) > NEAR) {
        delete visits[p.id];
        continue;
      }
      const v = (visits[p.id] ||= { ds, heat: 0, slid: false });
      if (b.hit && b.hit.v > 0.8) v.heat = 0;
      if (Math.abs(ds) < SLIDE && deg > 11 && b.speed > 9 && b.u > 0 && !v.slid) {
        if ((v.heat += dt) > 0.3) {
          v.slid = true;
          cheer(g, 'slide');
          note('pass', { at: p.id, how: 'slide', slow: b.speed, kmh: b.speed * 3.6 });
        }
      }
      if (v.ds * ds < 0) note('pass', { at: p.id, slow: b.speed, kmh: b.speed * 3.6 });
      v.ds = ds;
    }
    // the one who asked is a little way ahead
    const q = state().fanclub?.req;
    if (!q?.at) return void (hinted = null);
    const p = F.SPOT[q.at],
      ahead = p.road === road ? (p.s - b.s) * Math.cos(b.psi) : 0;
    if (ahead > 60 && ahead < 220 && hinted !== q.at) {
      hinted = q.at;
      say({ head: 'Your fan is just ahead ', jp: 'この先', text: F.needs(q), secs: 4 });
    } else if (ahead < -80) hinted = null;
  }

  return {
    arrive() {
      listKey = '';
      visits = {};
      if (camp.mode === 'roam') tonight();
      else hide();
    },
    leave() {
      hide();
      queue = [];
      shown = null;
      wait = 4;
    },
    moved() {
      visits = {};
    },
    step(dt) {
      const mode = camp.mode;
      if (mode === 'grid') knocks = 0;
      if (mode !== 'roam') {
        hide();
        shown = null;
        queue = [];
        return;
      }
      const s = state(),
        b = camp.body,
        S = E.S,
        level = F.levelOf(s.fans),
        idle = camp.idle && !camp.finds.busy;
      if (camp.battle.last && camp.battle.last !== battle) {
        battle = camp.battle.last;
        if (battle.won) note('battle');
      }
      if (b.speed > 3) {
        note('drive', { km: (b.speed * dt) / 1000 });
        if (idle) F.rest(s, dt);
      }
      if (camp.dA > 0) note('slide', { points: camp.dA });
      tonight();
      // the groups near enough to be seen
      let here = null;
      for (const g of list) {
        const R = ROAD[g.spot.road];
        let o = built[g.spot.id];
        if (R.di !== S.di || !E.worlds()[S.di]) {
          if (o) o.group.visible = false;
          continue;
        }
        const path = pathOf(g.spot.road);
        here ||= camp.path.pos(b.s, b.lat);
        const at = o?.here || path.pos(g.spot.s, g.spot.lat);
        if (Math.hypot(at.x - here.x, at.z - here.z) > SEEN) {
          if (o) o.group.visible = false;
          continue;
        }
        const tint = lightOf((PAINTS[camp.career.car?.look?.paint] || PAINTS[0]).hex),
          gold = level >= F.GOLD;
        o = groupFor(g, tint, gold);
        o.group.visible = true;
        kit.sheet.paint(tint, gold);
        o.up -= dt;
        // arms go up as you come near, higher still when they have seen you
        const far = Math.hypot(at.x - here.x, at.z - here.z),
          want = o.up > 0 ? 1 : far < 70 ? 0.6 : 0.15,
          u = o.cheer.value;
        o.cheer.value = u + (want - u) * Math.min(1, dt * (want > u ? 7 : 1.5));
        o.sway.value = 0.15 + o.cheer.value * 0.85;
        o.near.value = clamp((75 - far) / 25, 0, 1);
        if (o.age.value < 99) o.age.value += dt;
        o.sparks.visible = o.age.value < SPARK_LIFE;
      }
      if (idle) visit(dt);
      // one thing on the screen at a time
      if (shown) {
        line.hidden = !idle;
        if (!idle) return;
        if ((shown.left -= dt) <= 0) ((shown = null), (line.hidden = true), (wait = 1));
        return;
      }
      if (!idle || (wait -= dt) > 0) return;
      if (!queue.length) {
        wait = 1;
        if (level) news();
      }
      if (queue.length) show(queue.shift());
    },
    /** The horn has been sounded */
    horned() {
      if (camp.mode !== 'roam' || !camp.idle) return;
      const b = camp.body;
      for (const g of list) if (g.spot.road === camp.road && Math.abs(b.s - g.spot.s) < NEAR) cheer(g, 'horn');
    },
    /** A move has gone into the skill chain (after nightly.js has counted the near misses) */
    feat(chain, name) {
      if (camp.mode === 'roam' && name.startsWith('Near miss')) note('near', { count: chain.near || 0 });
    },
    banked(points) {
      if (camp.mode === 'roam') note('chain', { points });
    },
    /** A wall or a car, v: how hard. knock: harder than a brush (js/clean.js) */
    touch(v, knock) {
      if (!knock) return;
      knocks++;
      if (camp.mode === 'roam') F.touched(state(), camp.perk('slip'));
    },
    /** An event is over. out: what finishing it paid */
    finished(ev, out) {
      const a = { ev: ev.id, medal: out?.medal, clean: knocks <= camp.career.perk('spare'), car: state().current };
      note('finish', a);
      const got = F.worked(state(), a);
      if (got && got !== true) {
        E.pop(`${got.name}: deal done  +${yen(got.cash)} and ${num(got.fans)} fans`, 'cash');
        E.pop(`Their sticker is in the paint shop`, 'good');
        camp.save();
      }
    },
    /** What a rewind takes back: greetings (their fans go with rewind's bank), and how far the request has got */
    keep(r) {
      const f = state().fanclub,
        met = r.value(f?.met?.length || 0),
        q = f?.req,
        n = r.value(q?.n ?? NaN),
        d = r.value(knocks);
      if (!r.back) return;
      if (f?.met && f.met.length > met) {
        f.met.length = met;
        if (!met) delete f.met;
      }
      if (q) {
        if (n === n) q.n = n;
        else delete q.n;
      }
      knocks = d;
      visits = {};
    },
    /** For tests: tonight's groups and what has been built of them */
    get groups() {
      tonight();
      return list;
    },
    built,
  };
}

// ---------------------------------------------------------------- the page (kit: see menu.js)
/** In Records: where the club stands, and the way to its page */
export function fanRecords({ career, button, go }) {
  const n = F.levelOf(career.state.fans),
    L = F.LEVELS[n - 1];
  return mk(
    'div',
    { className: 'fc-record' },
    mk('h3', {}, 'Fan club ', jp('ファンクラブ')),
    mk('p', {
      className: 'cm-note',
      textContent: n ? `Level ${n} of ${F.TOP}, ${L.name}.` : `Nobody yet. It starts at ${num(F.LEVELS[0].from)} fans.`,
    }),
    button('Open the fan club', () => go('fans'), { 'data-k': 'fans' }),
  );
}

const TABS = [
  ['club', 'The club', 'クラブ'],
  ['tokens', 'Tokens', 'コイン'],
  ['request', 'Requests', 'お願い'],
  ['sponsors', 'Sponsors', 'スポンサー'],
];
let view = 'club';

/** The page lies over the live house (js/fanhouse.js): a bar along the top and one sheet. The rest is the room */
export function fanScreen({ career, button, sound, render, save, buy, payBar, attempt, wallet, back, show }) {
  const s = career.state,
    n = F.levelOf(s.fans),
    L = F.LEVELS[n - 1],
    next = F.LEVELS[n],
    from = n ? L.from : 0;
  show({ view });

  const club = () => [
    mk(
      'div',
      { className: 'fc-card' + (n >= F.GOLD ? ' fc-gold' : '') },
      mk('p', { className: 'fc-no', textContent: n ? `Member level ${n}` : 'Not formed yet' }),
      mk('h3', {}, mk('span', { textContent: n ? L.name : 'No fan club' }), jp(n ? L.jp : 'まだいない')),
      mk('p', { className: 'fc-fans' }, mk('b', { textContent: num(s.fans) }), ' fans'),
      mk(
        'div',
        { className: 'fc-bar' },
        mk('i', { style: `width:${next ? clamp((s.fans - from) / (next.from - from), 0, 1) * 100 : 100}%` }),
      ),
      mk('p', {
        className: 'fc-next',
        textContent: next
          ? `${num(next.from - s.fans)} more for ${next.name}: ${next.brings}`
          : 'There is nobody in town who does not know you.',
      }),
    ),
    mk(
      'ol',
      { className: 'fc-levels' },
      ...F.LEVELS.map((l, i) =>
        mk(
          'li',
          { className: i < n ? 'on' : '' },
          mk('b', { textContent: String(i + 1) }),
          mk('span', {}, mk('em', {}, l.name + ' ', jp(l.jp)), mk('small', { textContent: l.brings })),
          mk('i', { textContent: num(l.from) }),
        ),
      ),
    ),
  ];

  const counter = () => {
    const c = F.counter(s, today()),
      why = !c.limit
        ? `The counter opens at level ${F.ASKS}`
        : c.back
          ? 'The clock has been put back. Come again later'
          : !c.left
            ? 'Sold out for tonight'
            : s.cash < c.price
              ? 'Not enough money'
              : null;
    return [
      mk(
        'div',
        { className: 'fc-counter' },
        mk('p', { className: 'fc-no', textContent: 'Your prototype tokens' }),
        mk('p', { className: 'fc-coins' }, mk('i', { className: 'fc-coin' }), mk('b', { textContent: num(tokens(s)) })),
        mk('p', { textContent: 'They pay for class X parts and engine swaps.' }),
      ),
      mk(
        'div',
        { className: 'fc-box fc-tonight' },
        mk('h4', {}, mk('span', { textContent: 'Tonight' }), jp('今夜の分')),
        mk(
          'p',
          { className: 'fc-pips' },
          ...Array.from({ length: c.limit }, (_, i) => mk('i', { className: 'fc-coin' + (i < c.bought ? ' gone' : '') })),
        ),
        mk('p', {
          textContent: c.limit ? `${c.left} of ${c.limit} left. Each one costs more than the last.` : 'Nothing on the counter yet.',
        }),
        button(
          why || `Buy one for ${yen(c.price)}`,
          () => buy('Prototype token', c.price, () => attempt(F.buyToken(s, today()), 'A prototype token is yours'), { key: 'token' }),
          { class: 'cm-primary', 'data-k': 'token', 'aria-disabled': why ? 'true' : null, why },
        ),
      ),
      mk(
        'ol',
        { className: 'fc-levels fc-limits' },
        ...F.LEVELS.map((l, i) =>
          mk(
            'li',
            { className: i < n ? 'on' : '' },
            mk('b', { textContent: String(i + 1) }),
            mk('span', {}, mk('em', { textContent: l.name })),
            mk('i', { textContent: `${F.LIMITS[i + 1]} a night` }),
          ),
        ),
      ),
    ];
  };

  const request = () => {
    const q = s.fanclub?.req,
      pay = q && F.requestPay(q.c, n);
    return [
      mk(
        'div',
        { className: 'fc-box fc-request' },
        ...(n < F.ASKS
          ? [mk('p', { textContent: `At level ${F.ASKS} fans start asking you for things.` })]
          : q
            ? [
                mk('p', { className: 'fc-quote', textContent: `“${F.asks(q)}”` }),
                mk('p', { textContent: F.needs(q) + '.' }),
                F.progress(q) ? mk('p', { className: 'fc-got', textContent: F.progress(q) }) : null,
                mk('p', {
                  className: 'fc-pay',
                  textContent: `${yen(rules.pay(pay.cash, career.payPct('road')))} and ${num(pay.fans)} fans`,
                }),
              ]
            : [mk('p', { textContent: 'Nobody is asking just now. Drive a while and somebody will.' })]),
      ),
      mk('p', {
        className: 'fc-wait',
        textContent: `${num(s.fanclub?.done || 0)} requests met, ${num(s.fanclub?.met?.length || 0)} groups greeted tonight.`,
      }),
    ];
  };

  const sponsors = () => {
    if (n < F.FIRMS_AT)
      return [mk('div', { className: 'fc-box' }, mk('p', { textContent: `At level ${F.FIRMS_AT} firms come to you with deals.` }))];
    const deal = F.signed(s);
    return F.FIRMS.map(f => {
      const on = deal?.id === f.id,
        done = F.kept(s, f.id);
      return mk(
        'div',
        { className: `fc-box fc-firm fc-${f.id}` + (on ? ' on' : '') + (done ? ' done' : '') },
        mk('h4', {}, mk('span', { textContent: f.name }), jp(f.jp)),
        mk('p', { className: 'fc-quote', textContent: `“${f.says}”` }),
        mk('p', { textContent: f.goal + '.' }),
        mk('p', { className: 'fc-pay', textContent: `${yen(f.cash)}, ${num(f.fans)} fans and their sticker` }),
        done
          ? mk('p', { className: 'fc-got', textContent: 'Done and paid.' })
          : on
            ? mk('p', { className: 'fc-got', textContent: `Signed. ${deal.ev.length} of ${f.need}` })
            : deal
              ? mk('p', { className: 'fc-wait', textContent: 'One deal at a time.' })
              : button(
                  'Take the deal',
                  () => {
                    if (!F.sign(s, f.id)) return sound('deny');
                    sound('buy');
                    save();
                    render();
                  },
                  { class: 'cm-primary', 'data-k': 'sign-' + f.id },
                ),
      );
    });
  };

  const bar = payBar();
  return mk(
    'div',
    { className: 'fh', role: 'dialog', ariaLabel: 'Fan club' },
    mk(
      'div',
      { className: 'fh-head' },
      button('Back', () => back(), { class: 'cm-back', 'data-k': 'back', 'aria-label': 'Back' }),
      mk('h2', {}, 'Fan club', mk('small', { lang: 'ja', textContent: 'ファンクラブ' })),
      mk(
        'div',
        { className: 'fh-tabs' },
        ...TABS.map(([id, name, j]) =>
          button(
            name,
            () => {
              if (view === id) return;
              view = id;
              sound('ok');
              render();
            },
            { 'data-k': 'tab-' + id, 'aria-pressed': String(view === id) },
          ),
        ),
      ),
      wallet(),
    ),
    mk(
      'div',
      { className: 'fh-sheet fh-' + view },
      mk('div', { className: 'fh-body cm-body' }, ...{ club, tokens: counter, request, sponsors }[view]()),
      bar ? mk('footer', {}, ...bar) : null,
    ),
  );
}
