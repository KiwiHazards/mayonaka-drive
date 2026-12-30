// What moves in the Tama valley by itself: the level crossing (rules in js/levelcrossing.js) with its lamps and bars, the late
// train of two carriages, fireflies over the river, and what one hears out there: bell, train, frogs and crickets.
import { THREE, U, GLSL, Atlas, nightMaterial, glowMaterial, lin, rng } from '../kit.js';
import { Mason } from '../mason.js';
import { GATE, CARS, LONG } from '../levelcrossing.js';
import { cross, TRACK, PLACE, path, half, road } from '../tama.js';
import { land, riverY, toRiver } from './tama-land.js';

const { PI, sin, cos, abs, min, max, hypot, floor } = Math,
  HILL = 346, // where the railway goes into the hill on either side
  BEAT = 1.05, // seconds for both lamps to have been on once
  TAU = 2 * PI;
/** A frame on the railway, u metres from the road, x beside it; local -z runs along it */
const on = (u, x = 0, y = 0, yaw = 0) => {
  const p = TRACK.at(u);
  return new THREE.Matrix4().makeRotationY(-TRACK.a + yaw).setPosition(p.x + cos(TRACK.a) * x, y, p.z + sin(TRACK.a) * x);
};

function pictures(atlas) {
  const r = rng(77),
    mid = (c, t, x, y, size, col) =>
      [0, 1].forEach(k => Atlas.text(c, t, Math.round(x - Atlas.measure(t, size) / 2) + k, y, size > 14 ? col : col, size));
  // a window bay of a carriage: warm light, straps, late travellers asleep
  const bay = n =>
    atlas.draw(72, 24, c => {
      c.fillStyle = '#ffe9b8';
      c.fillRect(0, 0, 72, 24);
      c.fillStyle = '#e2b877';
      c.fillRect(0, 15, 72, 9);
      c.fillStyle = '#7a3a2a';
      for (let x = 2; x < 72; x += 18) c.fillRect(x, 14, 14, 10);
      c.fillStyle = '#c89c60';
      c.fillRect(0, 2, 72, 1);
      for (let i = 0; i < n; i++) {
        const x = 6 + ((r() * 4) | 0) * 18;
        c.fillStyle = ['#2c3350', '#4a2f3a', '#39443a'][(r() * 3) | 0];
        c.fillRect(x - 2, 13, 11, 11);
        c.fillStyle = '#d9a37c';
        c.fillRect(x + 1, 7, 6, 6);
        c.fillStyle = '#241a18';
        c.fillRect(x, 5, 8, 3);
      }
      c.fillStyle = '#5b4a44';
      for (let x = 0; x < 73; x += 18) c.fillRect(Math.min(x, 70), 0, 2, 24);
      c.fillRect(0, 0, 72, 1);
      c.fillRect(0, 23, 72, 1);
    });
  const A = { bays: [bay(0), bay(1), bay(2), bay(1)] };
  A.dest = atlas.draw(60, 18, c => {
    c.fillStyle = '#f6f2e4';
    c.fillRect(0, 0, 60, 18);
    mid(c, '終電 立川', 30, 3, 12, '#1a2a52');
  });
  A.name = atlas.draw(128, 44, c => {
    c.fillStyle = '#f3f1ea';
    c.fillRect(0, 0, 128, 44);
    c.fillStyle = '#c8602a';
    c.fillRect(0, 30, 128, 4);
    mid(c, '瀬音', 64, 3, 24, '#1c1a1e');
    c.fillStyle = '#f3f1ea';
    mid(c, 'Seoto', 64, 32, 12, '#1c1a1e');
  });
  A.cross = atlas.draw(64, 64, c => {
    c.save();
    c.translate(32, 32);
    for (const a of [-1, 1]) {
      c.save();
      c.rotate((a * PI) / 4);
      c.fillStyle = '#e8b81c';
      c.fillRect(-38, -6, 76, 12);
      c.fillStyle = '#17161a';
      for (let x = -32; x < 38; x += 16) c.fillRect(x, -6, 8, 12);
      c.restore();
    }
    c.restore();
  });
  A.stop = atlas.draw(64, 22, c => {
    c.fillStyle = '#17161a';
    c.fillRect(0, 0, 64, 22);
    mid(c, '踏切注意', 32, 4, 12, '#f2c230');
  });
  return A;
}
/** The line itself, its posts and lamps, the halt beside it. lamps: modes 10 and 11 are the two that burn in turn */
function standing(A) {
  const m = new Mason(),
    g = new Mason(),
    I = new THREE.Matrix4();
  // ballast, sleepers near the road, two rails
  for (let u = -HILL - 6; u < HILL + 6; u += 22) {
    m.at(on(u + 11))
      .set('#3b3734', 0, 0.02)
      .quad([-3.6, -1.3, 11], [-1.9, -0.05, 11], [-1.9, -0.05, -11], [-3.6, -1.3, -11])
      .quad([1.9, -0.05, 11], [3.6, -1.3, 11], [3.6, -1.3, -11], [1.9, -0.05, -11])
      .quad([-1.9, -0.05, 11], [1.9, -0.05, 11], [1.9, -0.05, -11], [-1.9, -0.05, -11]);
    m.set('#8b8f98', 0.03, 0.85);
    for (const x of [-0.53, 0.53]) m.box(x, -0.04, 0, 0.07, 0.13, 22, 'd');
  }
  for (let u = -90; u < 90; u += 0.95) if (abs(u) > 5.4) m.at(on(u)).set('#2f2722').box(0, -0.06, 0, 2, 0.07, 0.24, 'd');
  // planks between the rails where the road crosses
  for (const [x, w] of [
    [0, 0.94],
    [-1.35, 1.5],
    [1.35, 1.5],
  ])
    m.at(on(0, x)).set('#3a322b', 0, 0.12).box(0, -0.06, 0, w, 0.085, 10.4, 'd');
  // where it goes into the hills: a small stone mouth, earth over it
  for (const e of [-1, 1]) {
    m.at(on(e * HILL, 0, -1, e > 0 ? 0 : PI)); // local +z looks back towards the road
    m.set('#4c4740', 0, 0.03).box(-4.8, 0, 0, 5.4, 8.6, 1, '').box(4.8, 0, 0, 5.4, 8.6, 1, '').box(0, 5.7, 0, 4.4, 2.9, 1, '');
    m.set('#050507').quad([-2.2, 0, 0.1], [2.2, 0, 0.1], [2.2, 5.7, 0.1], [-2.2, 5.7, 0.1]);
    m.set('#6b6358').box(0, 8.6, 0.1, 15.2, 0.4, 1.5, '');
    m.set('#141c13', 0, 0, 0, 0.25)
      .quad([-7.5, 8.6, 0], [7.5, 8.6, 0], [13, 9.5, -70], [-13, 9.5, -70])
      .quad([7.5, -1, 0], [15, -1, -70], [13, 9.5, -70], [7.5, 8.6, 0])
      .quad([-15, -1, -70], [-7.5, -1, 0], [-7.5, 8.6, 0], [-13, 9.5, -70]);
  }
  // a post on each driver's left: stripes, the cross, two lamps; the box that turns the bars on either side of the road
  const stripes = (x, y, z, n, h, w) => {
    for (let i = 0; i < n; i++) m.set(i % 2 ? '#17161a' : '#d8a818', 0.01, 0.1).cyl(x, y + i * h, z, w, w, h, 8, false);
  };
  for (const dir of [1, -1]) {
    const s = cross.at - dir * (GATE + 0.55),
      lat = -dir * (half(s) + 0.95);
    m.at(path.frame(s, lat, 0, dir > 0 ? 0 : PI)); // +z looks at whoever comes
    g.at(path.frame(s, lat, 0, dir > 0 ? 0 : PI));
    stripes(0, 0, 0, 8, 0.45, 0.075);
    m.set('#ffffff', 0.5, 0, 1).sign(A.cross, 0, 2.95, 0.09, 1.05);
    m.set('#ffffff', 0.55, 0, 1).sign(A.stop, 0, 1.45, 0.1, 0.85);
    m.set('#17161a').box(0, 2.28, 0, 1.25, 0.1, 0.1, '');
    [-0.42, 0.42].forEach((x, i) => {
      m.set('#17161a', 0, 0.1).cyl(x, 2.05, 0, 0.001, 0.001, 0.001, 3, false);
      m.quad([x - 0.27, 2.06, 0.06], [x + 0.27, 2.06, 0.06], [x + 0.27, 2.6, 0.06], [x - 0.27, 2.6, 0.06]);
      m.set('#2a0a08').quad([x - 0.15, 2.18, 0.08], [x + 0.15, 2.18, 0.08], [x + 0.15, 2.48, 0.08], [x - 0.15, 2.48, 0.08]);
      m.set('#ff2a18', 5.5, 0, 10 + i).quad([x - 0.13, 2.2, 0.1], [x + 0.13, 2.2, 0.1], [x + 0.13, 2.46, 0.1], [x - 0.13, 2.46, 0.1]);
      m.set('#17161a').box(x, 2.6, 0.16, 0.56, 0.05, 0.3, '');
      // its glow: a soft round one that fades from the middle by its uv, so it is drawn as four quarters
      for (const [a, b] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        const R = 0.95,
          q = [
            [x, 2.33, 0.16],
            [x + a * R, 2.33, 0.16],
            [x + a * R, 2.33 + b * R, 0.16],
            [x, 2.33 + b * R, 0.16],
          ];
        g.set(lin('#ff2a18'), 0.3, 0, 10 + i);
        const v = (p, k) => g.vert(...p, 0, 0, 1, 0, k),
          c = v(q[0], 1),
          d = v(q[1], 0),
          e = v(q[2], 0),
          f = v(q[3], 0);
        g.i.push(c, d, e, c, e, f);
      }
    });
    // the bell under its cap
    m.set('#4a4e54', 0, 0.3).cyl(0, 3.55, 0, 0.2, 0.05, 0.22, 8);
  }
  for (const k of [-1, 1])
    for (const sd of [-1, 1]) {
      const s = cross.at + k * GATE;
      m.at(path.frame(s, sd * (half(s) + 0.62), 0))
        .set('#d8a818', 0.01, 0.1)
        .box(0, 0, 0, 0.42, 1.15, 0.42, 'd')
        .set('#17161a')
        .box(0, 0.5, 0, 0.43, 0.22, 0.43, '')
        .box(0, 1.15, 0, 0.3, 0.14, 0.3, '');
    }
  // a low fence of old rails and wire along the line, and the halt: a platform for two carriages, a bench, a lamp
  m.at(I);
  for (const e of [-1, 1])
    for (let u = 7; u < 44; u += 3)
      for (const x of [-3.4, 3.4])
        m.at(on(e * u, x))
          .set('#5b4a40')
          .box(0, -0.6, 0, 0.09, 1.5, 0.09, 'd')
          .set('#6f6a64')
          .box(0, 0.62, -1.5 * e, 0.03, 0.03, 3, '');
  const P0 = 48,
    P1 = 88,
    side = 3.05;
  m.at(on((P0 + P1) / 2, side))
    .set('#5e5a54', 0, 0.06)
    .box(0, -1.2, 0, 3, 2.1, P1 - P0, 'd')
    .set('#8c877c', 0.01, 0.05)
    .box(-1.36, 0.9, 0, 0.28, 0.03, P1 - P0, 'd')
    .set('#e8b81c', 0.03)
    .box(-0.95, 0.9, 0, 0.12, 0.02, P1 - P0, 'd');
  m.at(on(68, side + 0.5, 0.9, 0)); // the shelter
  for (const z of [-3, 3]) for (const x of [-0.6, 0.6]) m.set('#4a3626').box(x, 0, z, 0.12, 2.5, 0.12, 'd');
  m.set('#3d3027')
    .box(0.72, 0, 0, 0.07, 2.4, 6.1, 'd')
    .set('#46525e', 0, 0.2)
    .box(0, 2.5, 0, 2.3, 0.1, 7.4, '')
    .set('#5a4330')
    .box(0.35, 0.42, 0, 0.42, 0.07, 4, '')
    .set('#ffe8c0', 5)
    .box(0, 2.42, 0, 0.12, 0.06, 1.3, '');
  m.at(on(56, side + 1.2, 0.9, -PI / 2))
    .set('#4a4e54')
    .box(-1, 0, -0.05, 0.08, 2, 0.08, 'd')
    .box(1, 0, -0.05, 0.08, 2, 0.08, 'd')
    .set('#3a3e44')
    .quad([1.2, 1.05, -0.02], [-1.2, 1.05, -0.02], [-1.2, 1.9, -0.02], [1.2, 1.9, -0.02])
    .set('#ffffff', 1, 0, 1)
    .sign(A.name, 0, 1.05, 0.03, 2.4, 0.83);
  for (const u of [52, 84]) {
    m.at(on(u, side + 1.1, 0.9))
      .set('#4a4e54', 0, 0.2)
      .cyl(0, 0, 0, 0.07, 0.05, 3.6, 7, false)
      .set('#ffe2ae', 5.5)
      .cyl(0, 3.6, 0, 0.16, 0.16, 0.2, 8)
      .set('#4a4e54')
      .cyl(0, 3.8, 0, 0.34, 0.05, 0.14, 8);
  }
  return { m, g };
}
/** Two carriages, their front at z 0 and looking along -z. A: pictures {bays: [4], dest}; the colours below and above the belt line */
export function trainOf(A, RED = '#9c2f24', CREAM = '#d8c79c') {
  const m = new Mason(),
    g = new Mason(),
    X = 1.36;
  for (let c = 0; c < CARS; c++) {
    const z0 = c * LONG + 0.25,
      z1 = (c + 1) * LONG - 0.25,
      mid = (z0 + z1) / 2,
      l = z1 - z0;
    const skin = (sd, y0, y1, a, b, x = X) =>
      sd > 0 ? m.quad([x, y0, b], [x, y0, a], [x, y1, a], [x, y1, b]) : m.quad([-x, y0, a], [-x, y0, b], [-x, y1, b], [-x, y1, a]);
    const uv = (sd, rect, y0, y1, a, b, x) =>
      sd > 0
        ? m.quad([x, y0, b], [x, y0, a], [x, y1, a], [x, y1, b], rect.uv)
        : m.quad([-x, y0, a], [-x, y0, b], [-x, y1, b], [-x, y1, a], rect.uv);
    for (const sd of [-1, 1]) {
      m.set(RED, 0.035, 0.55);
      skin(sd, 0.72, 1.72, z0, z1);
      m.set(CREAM, 0.05, 0.5);
      skin(sd, 1.72, 1.98, z0, z1);
      skin(sd, 2.86, 3.35, z0, z1);
      // windows in four bays with three doors between them
      const n = 4,
        w = (l - 1.6) / n;
      for (let i = 0; i < n; i++) {
        const a = z0 + 0.8 + i * w + 0.62,
          b = a + w - 1.24;
        m.set(CREAM, 0.05, 0.5);
        skin(sd, 1.98, 2.86, i ? a - 1.24 + 0.98 : z0, a);
        if (i === n - 1) skin(sd, 1.98, 2.86, b, z1);
        m.set('#ffffff', 1.55, 0, 1);
        uv(sd, A.bays[(i + c * 2 + (sd > 0 ? 1 : 0)) % 4], 1.98, 2.86, a, b, X + 0.005);
        if (i) {
          // a door: a lit pane in a red leaf, dark seams
          const d = a - 1.24;
          m.set('#17161a');
          skin(sd, 0.85, 2.95, d - 0.02, d + 0.98, X + 0.004);
          m.set(RED, 0.045, 0.5);
          skin(sd, 0.9, 2.02, d + 0.03, d + 0.93, X + 0.01);
          m.set('#ffe4ae', 1.35);
          skin(sd, 2.02, 2.84, d + 0.1, d + 0.86, X + 0.01);
        }
      }
      g.set(lin('#ffc47a'), 0.17, 0, 0);
      // the light that falls beside the line
      const q = (x, z, k) => g.vert(sd * x, 0.05, z, 0, 1, 0, 0, k),
        a = q(1.5, z0, 1),
        b = q(1.5, z1, 1),
        e = q(5.2, z1, 0),
        f = q(5.2, z0, 0);
      g.i.push(a, b, e, a, e, f);
    }
    m.set('#6d6f76', 0.02, 0.25)
      .box(0, 3.35, mid, 2.5, 0.2, l, '')
      .set('#4d4f57')
      .box(0, 3.55, mid - 3, 1.5, 0.22, 3, '')
      .box(0, 3.55, mid + 4, 1.5, 0.22, 3, '');
    m.set('#141318').box(0, 0.5, mid, 2.5, 0.24, l, '');
    for (const e of [-6, 6]) {
      m.set('#1c1a20').box(0, 0.16, mid + e, 1.9, 0.42, 2.8, 't');
      for (const x of [-0.6, 0.6])
        for (const dz of [-0.9, 0.9]) m.set('#5b5a62', 0.02, 0.5).box(x, 0.03, mid + e + dz, 0.14, 0.66, 0.7, '');
    }
    // its ends: plain where the carriages meet, a face with windows, a board and lamps at the two ends of the train
    for (const [z, f] of [
      [z0, -1],
      [z1, 1],
    ]) {
      const face = (f < 0 && !c) || (f > 0 && c === CARS - 1);
      m.move(0, 0, z, f > 0 ? 0 : PI);
      m.set(RED, 0.035, 0.5)
        .quad([-X, 0.62, 0], [X, 0.62, 0], [X, 1.72, 0], [-X, 1.72, 0])
        .set(CREAM, 0.05, 0.5)
        .quad([-X, 1.72, 0], [X, 1.72, 0], [X, 3.35, 0], [-X, 3.35, 0]);
      if (face) {
        m.set('#17161a')
          .quad([-1.2, 1.9, 0.01], [1.2, 1.9, 0.01], [1.2, 2.82, 0.01], [-1.2, 2.82, 0.01])
          .set('#8fa9bf', f < 0 ? 0.18 : 0.3, 0.6);
        for (const x of [-0.8, 0, 0.8])
          m.quad([x - 0.34, 1.98, 0.02], [x + 0.34, 1.98, 0.02], [x + 0.34, 2.75, 0.02], [x - 0.34, 2.75, 0.02]);
        m.set('#ffffff', 1.5, 0, 1).sign(A.dest, 0, 2.93, 0.03, 1.15);
        for (const x of [-0.92, 0.92])
          m.set('#4a4e54')
            .box(x, 1.2, 0.02, 0.36, 0.36, 0.08, '')
            .set(f < 0 ? '#fff2cc' : '#ff2a1c', f < 0 ? 8 : 5)
            .box(x, 1.26, 0.07, 0.24, 0.24, 0.05, '');
        m.set('#26242c').box(0, 0.55, 0.25, 0.5, 0.36, 0.5, '');
      } else m.set('#201e26').box(0, 0.8, 0.12, 1.2, 2.2, 0.26, '');
      m.pop();
    }
  }
  // two beams ahead
  for (const x of [-0.92, 0.92]) {
    const c = g.set(lin('#ffeec2'), 0.16, 0, 0).vert(x, 1.38, -0.1, 0, 0, 1, 0, 1),
      a = g.vert(x - 1.9, 0.5, -17, 0, 0, 1, 0, 0),
      b = g.vert(x + 1.9, 0.5, -17, 0, 0, 1, 0, 0),
      d = g.vert(x + 1.2, 2.9, -17, 0, 0, 1, 0, 0),
      e = g.vert(x - 1.2, 2.9, -17, 0, 0, 1, 0, 0);
    g.i.push(c, a, b, c, b, d, c, d, e, c, e, a);
  }
  return { m, g };
}

// ---------------------------------------------------------------- fireflies
let fly = null;
const flyMaterial = () =>
  (fly ||= Object.assign(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U },
      vertexShader: `attribute float seed; varying float vK; uniform float uTime; void main(){ vec3 p=position; float a=seed*6.283; p+=vec3(sin(uTime*.31+a*3.)*1.6+sin(uTime*.13+a)*2.,sin(uTime*.47+a*5.)*.5,cos(uTime*.27+a*2.)*1.7); vK=pow(.5+.5*sin(uTime*1.7+a*7.),3.); vec4 v=viewMatrix*vec4(p,1.); vK*=smoothstep(130.,60.,-v.z)*smoothstep(1.5,5.,-v.z); gl_PointSize=clamp(150./max(-v.z,.1),2.,16.); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; varying float vK; ${GLSL} void main(){ if(uMirror>.5) discard; float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.62,1.,.28)*(pow(max(0.,1.-d),2.5)*1.3)*vK*(1.-uDay)*(1.-uRain)*(1.-uSeason.x),1.); }`,
    }),
    { userData: { kept: true } },
  ));
function fireflies() {
  const r = rng(9),
    P = [],
    S = [];
  for (let i = 0; i < 190; i++) {
    let x, y, z;
    if (i < 130) {
      const s = 9990 + r() * 480,
        p = path.pos(s, half(s, 1) + 2 + r() * 34);
      ((x = p.x), (z = p.z));
      const [d, t] = toRiver(x, z);
      y = max(land(x, z)[0], d < 13 ? riverY(t) : -9) + 0.5 + r() * 2.4;
    } else {
      const s = PLACE.grove - 26 + r() * 52,
        p = path.pos(s, -(8 + r() * 30));
      ((x = p.x), (z = p.z));
      y = 0.2 + r() * 2.2;
    }
    P.push(x, y, z);
    S.push(r());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(S, 1));
  g.computeBoundingSphere();
  const o = new THREE.Points(g, flyMaterial());
  o.renderOrder = 11;
  return o;
}
/** Drawn once when the campaign opens, so that no visit waits for its shader */
export function railSample() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  g.setAttribute('seed', new THREE.Float32BufferAttribute([0], 1));
  return [new THREE.Points(g, flyMaterial())];
}

/** Everything of it for the built valley w */
export function crossing(w) {
  const atlas = new Atlas(256),
    A = pictures(atlas),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    group = new THREE.Group(),
    keep = o => ((o.userData.always = true), group.add(o), o),
    st = standing(A),
    tr = trainOf(A);
  mat.userData.whole = true; // thin things that matter: never a thinner list for them
  mat.uniforms.uGlow = { value: [0, 0, 0, 0] };
  glow.uniforms.uGlow = mat.uniforms.uGlow;
  const line = keep(st.m.mesh(mat)),
    shine = keep(st.g.mesh(glow));
  shine.renderOrder = 10;
  // the bars: one shape, four times
  const arm = new Mason(),
    long = 4.25;
  for (let i = 0; i < 9; i++)
    arm
      .at(new THREE.Matrix4())
      .set(i % 2 ? '#17161a' : '#e0b01c', 0.12, 0.1)
      .box(((i + 0.5) * long) / 9, -0.065, 0, long / 9, 0.13, 0.09, '');
  arm
    .set('#ff2a18', 2.2)
    .box(long - 0.25, 0.05, 0, 0.09, 0.09, 0.09, '')
    .set('#3a3c42')
    .box(-0.35, -0.1, 0, 0.6, 0.2, 0.18, '');
  const geo = arm.build(),
    bars = [];
  for (const k of [0, 1])
    for (const sd of [-1, 1]) {
      const s = cross.at + (k ? GATE : -GATE),
        o = keep(new THREE.Mesh(geo, mat));
      o.matrixAutoUpdate = false;
      o.userData.root = path.frame(s, sd * (half(s) + 0.62), 1.22, sd > 0 ? PI : 0);
      bars.push(o);
    }
  const train = new THREE.Group(),
    halo = tr.g.mesh(glow);
  halo.renderOrder = 10;
  train.add(tr.m.mesh(mat), halo);
  train.visible = false;
  group.add(train, fireflies());
  // its lamps among the road's: the train's windows and headlamp, the red of the crossing, the lamps of the halt
  const lamp = (x, y, z, r, down) => {
      const l = { s: cross.at, x, y, z, r, c: [0, 0, 0], down };
      w.lights.push(l);
      return l;
    },
    at = (u, x, y) => {
      const v = new THREE.Vector3().setFromMatrixPosition(on(u, x, y));
      return [v.x, v.y, v.z];
    },
    head = lamp(0, -99, 0, 34, 0),
    body = [lamp(0, -99, 0, 14, 0), lamp(0, -99, 0, 14, 0)],
    red = lamp(...path.pos(cross.at, 0, 2.6).toArray(), 15, 0);
  for (const u of [52, 68, 84]) lamp(...at(u, 3.7, u === 68 ? 3.2 : 4.5), 13, 0.3).c = lin('#ffd092').map(v => v * 2.8);
  w.lights.sort((a, b) => a.s - b.s);
  const R = new THREE.Matrix4(),
    warm = lin('#ffd9a0'),
    WHITE = lin('#fff0cc'),
    HOT = lin('#ff3018');
  let beat = 0,
    clack = 0,
    next = 0,
    last = 0;
  const own = rng(4242); // its own chance numbers: the traffic's must not move
  const hear = (x, z, cam, near) => {
    const e = cam.matrixWorld.elements,
      dx = x - e[12],
      dz = z - e[14],
      d = hypot(dx, dz);
    return [1 / (1 + (d / near) ** 2), d < 1 ? 0 : max(-0.8, min(0.8, ((dx * e[0] + dz * e[2]) / d) * 0.8))];
  };
  const box = new THREE.Vector3();
  return {
    group,
    mats: [mat, glow],
    tex: atlas.tex,
    quiet: () => {},
    update(dt, t, info) {
      const cam = info.cam,
        P = road.sound,
        near = abs(info.s - cross.at) < 1500;
      // the lamps in turn, each with a soft edge
      const lit = cross.lit > 0,
        q = (cross.lit % BEAT) / BEAT,
        wave = k => (lit ? min(1, max(0, 0.5 + 2.6 * sin((q + k) * TAU))) : 0);
      mat.uniforms.uGlow.value[0] = wave(0);
      mat.uniforms.uGlow.value[1] = wave(0.5);
      for (let i = 0; i < 3; i++) red.c[i] = lit ? HOT[i] * 1.5 : 0;
      const down = cross.down * cross.down * (3 - 2 * cross.down);
      for (const o of bars) {
        o.matrix.multiplyMatrices(o.userData.root, R.makeRotationZ((1 - down) * 1.42));
        o.matrixWorldNeedsUpdate = true;
      }
      train.visible = cross.train && abs(cross.u) < 430 && near;
      const p = TRACK.at(cross.u * cross.way);
      if (cross.train) {
        train.position.set(p.x, 0.02, p.z);
        train.rotation.y = -TRACK.a + (cross.way > 0 ? 0 : PI);
        const put = (l, back, x, y, k, col) => {
          const v = TRACK.at((cross.u - back) * cross.way),
            open = abs(cross.u - back) < HILL ? 1 : 0;
          ((l.x = v.x), (l.y = y), (l.z = v.z));
          for (let i = 0; i < 3; i++) l.c[i] = col[i] * k * open;
        };
        put(head, -5, 0, 1.6, 3.2, WHITE);
        put(body[0], 9, 0, 2.2, 2.6, warm);
        put(body[1], 27, 0, 2.2, 2.6, warm);
      } else for (const l of [head, ...body]) l.c[0] = l.c[1] = l.c[2] = 0;
      if (!P?.wild || t === last) return;
      last = t;
      // the bell, half a beat apart; the wheels over the joints; what sings in the fields
      if (lit) {
        const b = floor((cross.lit / BEAT) * 2);
        if (b !== beat) {
          beat = b;
          const [v, pan] = hear(TRACK.x, TRACK.z, cam, 34);
          if (v > 0.004) P.wild('bell', v, pan);
        }
      }
      if (cross.train && cross.v > 1) {
        clack -= dt * cross.v;
        if (clack <= 0) {
          clack += LONG / 2;
          const c = TRACK.at((cross.u - LONG) * cross.way),
            [v, pan] = hear(c.x, c.z, cam, 30);
          if (v > 0.006 && abs(cross.u) < HILL + 30) P.wild('wheels', v * min(1, cross.v / 12), pan);
        }
      }
      next -= dt;
      if (next <= 0 && !info.photo) {
        const s = info.s;
        const y = box.setFromMatrixPosition(cam.matrixWorld).y;
        const frogs = s > 10440 && s < path.len - 330 ? 1 : s > 9900 ? 0.4 : 0,
          bugs = s > 340 && s < 10800 ? 0.8 : 0.35,
          open = 1 - min(1, road.roofed(s)),
          out = s > 310 && s < path.len - 310 ? 1 : 0;
        next = 0.16 + own() * (frogs ? 0.42 : 0.9);
        const k = (out * open * 0.6) / (1 + max(0, y - path.y(s) - 6) * 0.05),
          who = own() < frogs * 0.72 ? 'frog' : 'cricket';
        if (k > 0.02) P.wild(who, k * (who === 'frog' ? 1 : bugs) * (0.35 + 0.65 * own()), own() * 1.8 - 0.9, own());
      }
    },
  };
}
