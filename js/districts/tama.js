// The Tama valley (di 9): what stands along it. The road and its two long tunnels are made by js/districts/far.js from the data
// in js/tama.js, the ground, the woods, the water and the sky by js/districts/tama-land.js, the level crossing with its train
// by js/districts/tama-rail.js. Here: the short tunnels, poles and wires, lamps, rails, the village, the dam, the bridge over an
// arm of the lake, and the few lights there are.
import { THREE, Atlas, Mesher, lin, rng } from '../kit.js';
import { TUN, light } from '../road.js';
import { PLACES } from '../places.js';
import { TAMA, PLACE, TUBES, HALF, LAKE, HIGH, path, half, road, ZERO, begin, nextPart } from '../tama.js';
import { farSteps, sample } from './far.js';
import { Sheet } from './passland.js';
import {
  land,
  lie,
  wall,
  pad,
  inAir,
  ground,
  verge,
  plant,
  plantArt,
  buildSky,
  lakeSheet,
  paddySheet,
  riverSheet,
  water,
  landSample,
  GLEAM,
  landMaterial,
  riverY,
  toRiver,
} from './tama-land.js';
import { crossing, railSample } from './tama-rail.js';

const { PI, sin, cos, abs, min, max, hypot, round } = Math,
  L = path.len,
  WARM = '#ffc27a',
  M4 = () => new THREE.Matrix4();
/** A country road: one lane each way, a worn line down the middle, cracks, leaves under the trees by the lake */
const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w-.16,w-.13,al), paint=0.; vec3 pc=vec3(.60,.58,.54); float lanes=step(al,w-.4);
      alb*=.86+.22*n1; float wear=band(al,1.25,.32)+band(al,2.85,.32); alb*=1.-.15*min(wear,1.)*lanes;
      float mend=step(.83,h21(vec2(floor(s/11.),lat<0.?1.:2.)))*step(al,3.4)*step(.4,al); alb*=1.-.3*mend; float seam=mend*(1.-smoothstep(.0,.06,min(fract(s/11.),1.-fract(s/11.))*11.)); alb*=1.-.4*seam;
      float cr=abs(vnoise(vec2(s*.55,lat*1.3))-.5)+.35*abs(vnoise(vec2(s*2.1,lat*3.1))-.5); alb*=1.-.45*(1.-smoothstep(.006,.022,cr))*step(.5,vnoise(vec2(s*.03,3.)))*lanes;
      float mid=band(lat,0.,.07)*step(fract(s/9.),.55), edge=band(al,3.62,.07); paint=max(mid,edge*.8); paint*=.35+.65*smoothstep(.2,.6,n2+.3*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.8);
      float wood=(1.-smoothstep(8300.,8600.,s))*smoothstep(520.,700.,s); vec2 lf=vec2(s*3.2,lat*3.2)+vP.xz*0.; vec2 li=floor(lf),lq=fract(lf)-.5; float leaf=step(.93-.16*smoothstep(2.6,4.,al),h21(li))*smoothstep(.36,.2,length(lq*vec2(1.,1.7)+(vec2(h21(li+3.),h21(li+8.))-.5)*.4))*wood; alb=mix(alb,mix(vec3(.13,.05,.018),vec3(.15,.10,.03),h21(li+5.)),leaf*.75);
      alb=mix(alb,vec3(.095,.092,.085)*(.6+.6*n2),walk);`;

// ---------------------------------------------------------------- pictures
let ART = null;
/** Everything that is painted, once, before anything is built with it */
function paint(atlas) {
  const A = (ART = {}),
    tile = (w, h, f) => atlas.draw(w, h, f),
    say = (c, t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size)),
    mid = (c, t, x, y, size, col) => say(c, t, round(x - Atlas.measure(t, size) / 2), y, size, col),
    r = rng(451);
  // sliding paper windows with a lamp behind: warm, uneven, a shadow or two
  const shoji = (who, w = 96) =>
    tile(w, 48, c => {
      const g = c.createRadialGradient(w * 0.4, 20, 4, w * 0.45, 22, w * 0.62);
      g.addColorStop(0, '#ffe2a6');
      g.addColorStop(0.55, '#e9a04e');
      g.addColorStop(1, '#8c4a20');
      c.fillStyle = g;
      c.fillRect(0, 0, w, 48);
      if (who) {
        c.fillStyle = 'rgba(70,30,14,.55)';
        const x = who === 1 ? w * 0.62 : w * 0.24;
        c.beginPath();
        c.arc(x, 25, 5, 0, 7);
        c.fill();
        c.fillRect(x - 8, 30, 17, 18);
      }
      c.fillStyle = '#4a2a16';
      for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 1, 48);
      for (let y = 7; y < 40; y += 8) c.fillRect(0, y, w, 1);
      c.fillStyle = '#2a170d';
      for (let x = 0; x <= w; x += 24) c.fillRect(min(x, w - 2) - 1, 0, 3, 48);
      c.fillRect(0, 0, w, 2);
      c.fillRect(0, 41, w, 7);
    });
  A.shoji = [shoji(0), shoji(1), shoji(2)];
  A.small = tile(32, 32, c => {
    c.fillStyle = '#e8a659';
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#ffdc9c';
    c.fillRect(3, 3, 26, 14);
    c.fillStyle = '#3a2214';
    for (const x of [0, 10, 20, 30]) c.fillRect(x, 0, 2, 32);
    for (const y of [0, 14, 30]) c.fillRect(0, y, 32, 2);
  });
  A.shut = tile(96, 48, c => {
    for (let x = 0; x < 96; x += 6) {
      c.fillStyle = ['#4a3626', '#3f2d20', '#54402e'][(r() * 3) | 0];
      c.fillRect(x, 0, 6, 48);
      c.fillStyle = '#20150e';
      c.fillRect(x, 0, 1, 48);
    }
    c.fillRect(0, 22, 96, 2);
  });
  A.plank = tile(96, 48, c => {
    for (let y = 0; y < 48; y += 6) {
      c.fillStyle = ['#3a2a1e', '#443224', '#33251a'][(r() * 3) | 0];
      c.fillRect(0, y, 96, 6);
      c.fillStyle = '#1b120c';
      c.fillRect(0, y, 96, 1);
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(20,12,8,.35)';
      c.fillRect(r() * 96, r() * 48, 6 + r() * 14, 1);
    }
  });
  // a roof of dark glazed tiles, seen from above: rows and rolls
  A.tiles = tile(128, 64, c => {
    c.fillStyle = '#39404f';
    c.fillRect(0, 0, 128, 64);
    for (let y = 0; y < 64; y += 5)
      for (let x = 0; x < 128; x += 5) {
        const v = 0.75 + r() * 0.5;
        c.fillStyle = `rgb(${50 * v},${57 * v},${74 * v})`;
        c.fillRect(x, y, 4, 4);
        c.fillStyle = '#7785a0';
        c.fillRect(x, y, 1, 2);
        c.fillStyle = '#161a24';
        c.fillRect(x, y + 4, 5, 1);
      }
  });
  A.thatch = tile(128, 64, c => {
    c.fillStyle = '#4c4132';
    c.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['#5f523f', '#3b3226', '#6d604a', '#33402a'][(r() * 4) | 0];
      c.fillRect(r() * 128, r() * 64, 1, 3 + r() * 6);
    }
  });
  const board = (w, h, bg, rows, edge = '#e8e4da') =>
    tile(w, h, c => {
      c.fillStyle = edge;
      c.fillRect(0, 0, w, h);
      c.fillStyle = bg;
      c.fillRect(2, 2, w - 4, h - 4);
      for (const [t, y, size, col = '#ffffff'] of rows) mid(c, t, w / 2, y, size, col);
    });
  const BLUE = '#1c4f9c',
    GREEN = '#0b5a3c';
  A.way = {
    shinjuku: board(176, 88, BLUE, [
      ['新宿', 8, 32],
      ['Shinjuku', 42, 12],
      ['1 km', 60, 16],
    ]),
    lake: board(176, 88, BLUE, [
      ['奥多摩湖', 8, 32],
      ['Lake Okutama', 42, 12],
      ['小河内ダム', 60, 16],
    ]),
    chuo: board(176, 88, GREEN, [
      ['中央道', 8, 32],
      ['Chuo Expressway', 42, 12],
      ['2 km', 60, 16],
    ]),
    village: board(176, 88, BLUE, [
      ['瀬音', 8, 32],
      ['Seoto', 42, 12],
      ['3 km', 60, 16],
    ]),
    mountain: board(176, 88, BLUE, [
      ['黒髪山', 8, 32],
      ['Mt Kurokami', 42, 12],
      ['冬期閉鎖', 60, 16],
    ]),
  };
  A.closed = board(
    176,
    72,
    '#f2c230',
    [
      ['この先 通行止', 8, 24, '#16141c'],
      ['Road closed', 38, 16, '#16141c'],
    ],
    '#16141c',
  );
  A.dam = board(192, 60, '#5b5a58', [
    ['小河内ダム', 7, 32, '#f4eedd'],
    ['Ogochi Dam', 41, 12, '#e2dccb'],
  ]);
  A.tube = {};
  for (const [, , jp, en] of TUBES)
    A.tube[jp] = tile(160, 44, c => {
      c.fillStyle = '#201c1c';
      c.fillRect(0, 0, 160, 44);
      c.fillStyle = '#8f8678';
      c.fillRect(2, 2, 156, 40);
      mid(c, jp, 80, 4, 24, '#1d1a18');
      mid(c, en, 80, 29, 12, '#2a2622');
    });
  A.tofu = tile(192, 48, c => {
    c.fillStyle = '#5b3d22';
    c.fillRect(0, 0, 192, 48);
    c.fillStyle = '#6d4b2b';
    for (let y = 3; y < 48; y += 9) c.fillRect(2, y, 188, 5);
    mid(c, '豆腐 せおとや', 96, 8, 24, '#fff3d8');
    mid(c, 'Seotoya tofu, since 1951', 96, 33, 12, '#f0d8a8');
  });
  A.noren = tile(96, 36, c => {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#274a7c';
      c.fillRect(i * 24 + 1, 0, 22, 36 - (i % 2));
    }
    ['と', 'う', 'ふ', '屋'].forEach((t, i) => say(c, t, i * 24 + 4, 8, 16, '#f4f0e4'));
  });
  A.counter = tile(128, 48, c => {
    c.fillStyle = '#fff0c8';
    c.fillRect(0, 0, 128, 48);
    c.fillStyle = '#d8b98a';
    c.fillRect(0, 0, 128, 5);
    c.fillStyle = '#9ab4bc';
    c.fillRect(4, 26, 120, 22);
    c.fillStyle = '#eef6f4';
    for (let i = 0; i < 9; i++) c.fillRect(8 + i * 13, 29, 9, 6);
    c.fillStyle = '#5d8088';
    c.fillRect(4, 38, 120, 3);
    // a man in white at work
    c.fillStyle = '#fbfbf4';
    c.fillRect(80, 13, 15, 14);
    c.fillStyle = '#c98f66';
    c.fillRect(84, 6, 7, 7);
    c.fillStyle = '#fbfbf4';
    c.fillRect(83, 3, 9, 4);
    c.fillStyle = '#7c5a38';
    c.fillRect(10, 9, 44, 3);
    for (let i = 0; i < 6; i++) c.fillRect(13 + i * 7, 13, 4, 8);
  });
  A.inn = tile(64, 160, c => {
    c.fillStyle = '#2b1610';
    c.fillRect(0, 0, 64, 160);
    c.fillStyle = '#fbe6b4';
    c.fillRect(4, 4, 56, 152);
    ['湖', '畔', '亭'].forEach((t, i) => say(c, t, 16, 14 + i * 38, 32, '#7a1f16'));
    mid(c, 'Kohantei', 32, 136, 12, '#5b2a1c');
  });
  A.station = board(
    192,
    56,
    '#f3f1ea',
    [
      ['瀬音', 6, 24, '#1c1a1e'],
      ['Seoto', 36, 12, '#1c1a1e'],
    ],
    '#2f6f56',
  );
  A.shop = tile(96, 40, c => {
    c.fillStyle = '#a92a1e';
    c.fillRect(0, 0, 96, 40);
    mid(c, '酒 たばこ', 48, 6, 16, '#fff1cc');
    mid(c, 'Yamane store', 48, 25, 12, '#ffd9a0');
  });
  A.bus = tile(40, 72, c => {
    c.fillStyle = '#e9e5d8';
    c.beginPath();
    c.arc(20, 20, 19, 0, 7);
    c.fill();
    c.fillStyle = '#c23b2c';
    c.fillRect(1, 14, 38, 12);
    mid(c, 'バス停', 20, 14, 12, '#ffffff');
    c.fillStyle = '#e9e5d8';
    c.fillRect(6, 42, 28, 30);
    c.fillStyle = '#5c5a60';
    for (let y = 46; y < 70; y += 4) c.fillRect(9, y, 22, 1);
  });
  const machine = (top, col, drinks) =>
    tile(48, 88, c => {
      c.fillStyle = col;
      c.fillRect(0, 0, 48, 88);
      c.fillStyle = '#f8fbff';
      c.fillRect(3, 14, 42, 40);
      mid(c, top, 24, 1, 12, '#ffffff');
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 6; x++) {
          c.fillStyle = drinks[(x * 5 + y * 3) % drinks.length];
          c.fillRect(6 + x * 6.4, 16 + y * 13, 4, 8);
          c.fillStyle = '#3a4a5a';
          c.fillRect(5 + x * 6.4, 25 + y * 13, 6, 1);
        }
      c.fillStyle = '#1a1c24';
      c.fillRect(6, 68, 36, 12);
      c.fillStyle = '#ffd04a';
      c.fillRect(36, 58, 5, 5);
    });
  A.machine = [
    machine('のみもの', '#b8281e', ['#c9382a', '#e8b02c', '#2a6a3a', '#7a4a2a', '#e8e4da']),
    machine('コーヒー', '#1f4f9a', ['#6a3a1c', '#2a1a12', '#d8b888', '#b8281e', '#3a5a8a']),
  ];
  A.arrow = tile(28, 36, c => {
    c.fillStyle = '#f0ece0';
    c.fillRect(0, 0, 28, 36);
    c.fillStyle = '#c22a1e';
    for (let y = 0; y < 36; y++) {
      const x = 5 + (y < 18 ? y : 36 - y) * 0.75;
      c.fillRect(x, y, 9, 1);
    }
  });
  A.back = tile(8, 8, c => {
    c.fillStyle = '#4a4f55';
    c.fillRect(0, 0, 8, 8);
  });
  A.lattice = tile(64, 64, c => {
    c.fillStyle = '#c8371f';
    c.fillRect(0, 0, 4, 64);
    c.fillRect(60, 0, 4, 64);
    c.lineWidth = 3;
    c.strokeStyle = '#c8371f';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(64, 64);
    c.moveTo(64, 0);
    c.lineTo(0, 64);
    c.stroke();
  });
  return A;
}

// ---------------------------------------------------------------- helpers
/** A frame standing on the ground at s, lat, its +z looking at the road. turn: yaw added */
function stand(s, lat, turn = 0, up = 0) {
  const m = path.faceRoad(s, lat, 0),
    e = m.elements,
    p = path.at(s),
    q = land(e[12], e[14])[0];
  e[13] = max(q, p.y - 40) + up;
  if (turn) m.multiply(M4().makeRotationY(turn));
  return m;
}
const gleams = []; // lamps whose light lies on the lake: [x, y, z, strength, colour]
/** A light at a place in the world, among the road's own by the s it stands at */
function lampAt(ctx, s, x, y, z, { color = WARM, reach = 16, power = 1, down = 0.5, gleam = 0 } = {}) {
  ctx.lights.push({ s, x, y, z, r: reach, c: lin(color).map(v => v * power * 3), down });
  if (gleam) gleams.push([x, y, z, gleam, lin(color)]);
}
const world3 = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
/** A soft round glow, always there in clear air as well */
function halo(ctx, s, m, x, y, z, r, color, k) {
  const g = ctx.glows.at(s).at(m);
  g.set(lin(color), k, 0, 1).quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]);
}

/** One of the short old tunnels: its lining, its lamps and the two stone mouths */
function* tube(ctx, a, b, name) {
  const W = HALF + 0.5,
    prof = [
      [W, -0.05],
      [W, 1.1],
      [W, 2.7],
      [W - 0.35, 3.9],
      [W - 1.2, 5],
      [W - 2.6, 5.75],
      [0, 6.05],
    ],
    n = Math.ceil((b - a) / 4),
    at = (s, j, sd) => path.pos(s, prof[j][0] * sd, prof[j][1]);
  for (let i = 0; i < n; i++) {
    const s0 = a + ((b - a) * i) / n,
      s1 = a + ((b - a) * (i + 1)) / n,
      m = ctx.chunks.at(s0).at(M4());
    for (const sd of [-1, 1])
      for (let j = 0; j + 1 < prof.length; j++) {
        const col = lin(j === 0 ? '#3b3836' : j === 1 ? '#6d655a' : '#5a534b'),
          v = (s, k) => {
            const p = at(s, k, sd),
              c = path.pos(s, 0, 2.6),
              d = abs(((s - a + 9) % 18) - 9),
              lit = Math.exp(-((d / 4.5) ** 2)) * Math.exp(-(((prof[k][1] - 4.6) / 1.9) ** 2)) * (sd > 0 ? 1 : 0.4);
            m.set(
              col.map((q, e) => q * [1, 0.72, 0.42][e]),
              0.02 + lit * 0.75,
            );
            c.sub(p).normalize();
            return m.vert(p.x, p.y, p.z, c.x, c.y, c.z);
          },
          p = v(s0, j),
          q = v(s1, j),
          r = v(s1, j + 1),
          t = v(s0, j + 1);
        sd < 0 ? m.i.push(p, q, r, p, r, t) : m.i.push(q, p, t, q, t, r);
      }
    if (i % 12 === 11) yield;
  }
  for (let s = a + 9; s < b - 4; s += 18) {
    const m = ctx.chunks.at(s).at(path.frame(s, 0, 0));
    m.set('#2c2826').box(3.05, 5.02, 0, 0.3, 0.14, 1.3, '').set([1, 0.62, 0.28], 5).box(3, 4.93, 0, 0.22, 0.1, 1.1, 't');
    light(ctx.lights, path, s, 2.6, 4.8, { color: '#ffa458', reach: 19, power: 1.5, down: 0.4 });
  }
  // the mouths: dressed stone with a darker ring, a name plate, a sill of earth behind
  for (const [s, face] of [
    [a, PI],
    [b, 0],
  ]) {
    const m = ctx.chunks.at(s).at(path.frame(s, 0, 0, face)),
      X = 14.6,
      H = 9.5,
      hole = prof,
      stone = new Sheet(),
      F = path.frame(s, 0, 0, face),
      N = new THREE.Vector3(0, 0, 1).transformDirection(F).toArray(),
      laid4 = (sd, ...q) => {
        const i = q.map(([x, y]) => stone.vert(world3(F, sd * x, y, 0).toArray(), N, [sd * x + 40, y], [1, H, 0, path.y(s)]));
        sd > 0 ? stone.i.push(i[0], i[1], i[2], i[0], i[2], i[3]) : stone.i.push(i[1], i[0], i[3], i[1], i[3], i[2]);
      };
    for (const sd of [-1, 1]) {
      const Q = (p, q, r, t) => (sd > 0 ? m.quad(p, q, r, t) : m.quad(q, p, t, r));
      for (let j = 0; j + 1 < hole.length; j++) {
        const [x0, y0] = hole[j],
          [x1, y1] = hole[j + 1],
          // the ring stands a hand's breadth proud of the wall
          k = 0.75,
          o = (x, y) => [x + (x > W - 0.2 ? k : k * 0.7), y > 5.7 ? y + k : y + (y > 3 ? k * 0.6 : 0)],
          [u0, v0] = o(x0, y0),
          [u1, v1] = o(x1, y1);
        m.set(j % 2 ? '#7b7266' : '#6b6358', 0, 0.05);
        Q([sd * x0, y0, 0.16], [sd * u0, v0, 0.16], [sd * (x1 ? u1 : 0), v1, 0.16], [sd * x1, y1, 0.16]);
        m.set('#4c463e');
        Q([sd * u0, v0, 0.16], [sd * u0, v0, 0], [sd * (x1 ? u1 : 0), v1, 0], [sd * (x1 ? u1 : 0), v1, 0.16]);
        // the wall beyond it, of laid stones
        laid4(sd, [u0, v0], [X, v0], [X, v1], [x1 ? u1 : 0, v1]);
      }
      const top = prof[6][1] + 0.75;
      laid4(sd, [0, top], [X, top], [X, H], [0, H]);
    }
    ctx.group.add(stone.mesh(landMaterial()));
    m.set('#6f675b', 0, 0.05).box(0, H, -0.35, 2 * X, 0.5, 1.2, '');
    m.set('#1d2417').quad([-X, H - 0.05, -0.2], [X, H - 0.05, -0.2], [X, H + 1.6, -15], [-X, H + 1.6, -15]);
    m.set('#ffffff', 0.75, 0, 1).sign(ART.tube[name], 0, 7.15, 0.09, 4.4);
    // a lamp over the name, for those who come out of the dark
    m.set('#3a3632').bar([0, 8.75, 0], [0, 8.9, 1], 0.07).set('#ffdca0', 5).box(0, 8.68, 1, 0.5, 0.12, 0.24, '');
    halo(ctx, s, path.frame(s, 0, 0, face), 0, 8.7, 1.1, 2.4, WARM, 0.35);
    const q = world3(path.frame(s, 0, 0, face), 0, 8.3, 1.4);
    lampAt(ctx, s, q.x, q.y, q.z, { reach: 15, power: 1.1 });
    yield;
  }
}

// ---------------------------------------------------------------- poles, lamps, rails, boards
const GAP = 38, // metres between two poles
  LAMPS = new Map(), // which poles carry a lamp: pole number to strength
  SKIP = [
    [TUN - 1, TUN + 46],
    ...TUBES.map(([a, b]) => [a - 6, b + 6]),
    ...[PLACE.dam, PLACE.inlet].map(([a, b]) => [a - 14, b + 14]),
    [PLACE.cross - 13, PLACE.cross + 13],
    [L - TUN - 40, L],
  ];
/** The side the poles stand on: the hill's, away from the water; on the level the left */
const poleSide = s => (s > 3000 && s < PLACE.dam[0] ? 1 : -1);
const spot = i => {
  const s = i * GAP;
  if (s < TUN || s > L - TUN || SKIP.some(([a, b]) => s > a && s < b)) return null;
  const sd = poleSide(s);
  return { s, sd, lat: sd * (half(s, sd) + (wall(s, sd) > 0.8 ? 1.15 : 0.95)) };
};
for (let i = 0, last = -1e9; i * GAP < L; i++) {
  const q = spot(i);
  if (!q) continue;
  const town = q.s > PLACE.village[0] - 30 && q.s < PLACE.village[1] + 20,
    want = town ? 70 : q.s > 8250 && q.s < 10400 ? 185 : 225;
  if (q.s - last >= want) ((last = q.s), LAMPS.set(i, town ? 1 : 1.15));
}
function* poles(ctx, a, b) {
  const wood = '#4a3d33',
    hook = q => path.pos(q.s, q.lat, 0),
    top = q => {
      const p = hook(q),
        y = max(p.y, wall(q.s, q.sd) > 0.8 ? p.y + 1.6 : p.y - 0.2);
      return [p, y];
    };
  let n = 0;
  for (let i = Math.ceil(a / GAP); i * GAP < b; i++) {
    const q = spot(i);
    if (!q) continue;
    const m = ctx.chunks.at(q.s),
      [p, y] = top(q),
      f = path.faceRoad(q.s, q.lat, 0),
      base = y - p.y,
      tilt = sin(i * 12.9) * 0.03;
    f.elements[13] = p.y;
    m.at(f).move(0, 0, 0, 0, tilt, tilt * 0.7);
    m.set(wood, 0, 0.06).cyl(0, base - 0.6, 0, 0.17, 0.12, 9.2, 7, false);
    m.set('#3a3230')
      .box(0, base + 7.9, 0, 1.9, 0.12, 0.12, '')
      .box(0, base + 7.1, 0, 1.3, 0.1, 0.1, '');
    for (const x of [-0.85, 0, 0.85]) m.set('#d6d2c4', 0.02, 0.4).cyl(x, base + 8.02, 0, 0.05, 0.05, 0.16, 5);
    if (i % 5 === 2) m.set('#5b5e64', 0, 0.2).cyl(0.42, base + 5.9, 0, 0.27, 0.27, 0.85, 9); // a transformer
    m.set('#e0b42a', 0.02).cyl(0, base + 0.5, 0, 0.185, 0.18, 1.3, 7, false);
    m.pop();
    const k = LAMPS.get(i);
    if (k) {
      const arm = 1.7,
        h = base + 5.6;
      m.at(f);
      m.set('#5a564e')
        .bar([0, h - 0.5, 0], [0, h + 0.12, arm], 0.06)
        .set('#6d6a62', 0, 0.2)
        .cyl(0, h + 0.02, arm, 0.36, 0.1, 0.16, 10);
      m.set('#ffe0a8', 6).cyl(0, h - 0.1, arm, 0.1, 0.13, 0.13, 8);
      halo(ctx, q.s, f, 0, h - 0.05, arm, 1.5, WARM, 0.5);
      ctx.glows
        .at(q.s)
        .at(f)
        .set(lin(WARM), 0.075, 1)
        .cyl(0, base > 1 ? 0.05 : base, arm, 3.1, 0.12, h - 0.15, 12, false);
      const v = world3(f, 0, h - 0.1, arm);
      lampAt(ctx, q.s, v.x, v.y, v.z, { reach: 23, power: 1.9 * k, down: 0.75, gleam: q.s > 3060 && q.s < PLACE.dam[0] ? 0.7 : 0 });
    }
    // three wires to the next pole, hanging
    const r = spot(i + 1);
    if (r && r.sd === q.sd) {
      const [p1, y1] = top(r),
        a0 = path.at(q.s).a,
        a1 = path.at(r.s).a;
      m.at(M4()).set('#1a181c');
      for (const [x, up, sag] of [
        [-0.85, 8.2, 0.75],
        [0.85, 8.2, 0.8],
        [0.5, 7.15, 1],
      ]) {
        let was = null;
        for (let k = 0; k <= 4; k++) {
          const t = k / 4,
            u = [
              p.x + sin(a0) * x + (p1.x + sin(a1) * x - p.x - sin(a0) * x) * t,
              y + up + (y1 - y) * t - sag * 4 * t * (1 - t),
              p.z - cos(a0) * x + (p1.z - cos(a1) * x - p.z + cos(a0) * x) * t,
            ];
          if (was) {
            m.quad([was[0], was[1] - 0.02, was[2]], [u[0], u[1] - 0.02, u[2]], [u[0], u[1] + 0.02, u[2]], [was[0], was[1] + 0.02, was[2]]);
            m.quad([u[0], u[1] - 0.02, u[2]], [was[0], was[1] - 0.02, was[2]], [was[0], was[1] + 0.02, was[2]], [u[0], u[1] + 0.02, u[2]]);
          }
          was = u;
        }
      }
    }
    if (++n % 5 === 0) yield;
  }
}
/** A rail where the ground falls to the water, white posts with a red band at the fields, arrows in the tight bends */
function* rails(ctx, a, b) {
  let n = 0;
  for (const sd of [-1, 1])
    for (let s = Math.ceil(a / 4) * 4; s < b; s += 4) {
      if (s < TUN + 6 || s > L - TUN - 8 || inAir(s, -1) || TUBES.some(([p, q]) => s > p - 2 && s < q + 1)) continue;
      const m = ctx.chunks.at(s),
        f = lie(s, sd);
      if (f < -0.2 && pad(s, sd)[0] < 0.5) {
        const P = (q, y, o = 0.24) => {
          const v = path.pos(q, sd * (half(q, sd) + o), y);
          return [v.x, v.y, v.z];
        };
        m.at(M4()).set('#8d9298', 0.015, 0.45);
        for (const [y0, y1, o0, o1] of [
          [0.52, 0.66, 0.3, 0.2],
          [0.66, 0.8, 0.2, 0.3],
        ]) {
          const q = [P(s, y0, o0), P(s + 4, y0, o0), P(s + 4, y1, o1), P(s, y1, o1)];
          sd > 0 ? m.quad(q[1], q[0], q[3], q[2]) : m.quad(...q);
          sd > 0 ? m.quad(...q) : m.quad(q[1], q[0], q[3], q[2]);
        }
        m.at(path.frame(s, sd * (half(s, sd) + 0.38), 0))
          .set('#6d7278', 0, 0.3)
          .box(0, -0.4, 0, 0.13, 1.16, 0.13, 'd');
        if (s % 24 === 0) m.set(sd > 0 ? '#ffb040' : '#f4f0e0', 1.3).box(-sd * 0.14, 0.62, 0, 0.03, 0.1, 0.14, '');
      } else if (abs(f) < 0.1 && s % 28 === 0 && abs(s - PLACE.cross) > 12 && pad(s, sd)[0] < 0.3) {
        m.at(path.frame(s, sd * (half(s, sd) + 0.3), 0));
        m.set('#d8d4c8', 0.02, 0.1).cyl(0, 0, 0, 0.055, 0.055, 0.85, 6);
        m.set(sd > 0 ? '#ff9a30' : '#f4f0e0', 1.4).cyl(0, 0.66, 0, 0.06, 0.06, 0.09, 6, false);
      }
      if (
        abs(path.curve(s)) > 1 / 156 &&
        s % 16 === 0 &&
        !(sd > 0 && abs(s - PLACE.mountain) < 16) &&
        path.curve(s) * sd < 0 &&
        !inAir(s, 3)
      ) {
        // arrows on the outside of a bend, one side for each direction
        const up = wall(s, sd) > 0.8 ? wall(s, sd) + 0.1 : 0.75,
          h = m.at(path.faceRoad(s, sd * (half(s, sd) + 0.5), 0));
        h.set('#4a4f55').box(0, up - 0.75, -0.04, 0.07, 1.4, 0.05, 'd');
        const [u0, v0, u1, v1] = ART.arrow.uv;
        for (const [x, yaw] of [
          [-0.34, -0.75],
          [0.34, 0.75],
        ]) {
          h.move(x, up, 0, yaw).set('#ffffff', 0.5, 0, 1);
          // the arrow points the way the road goes for whoever sees this face
          const left = yaw < 0 === sd > 0 ? sd > 0 : sd > 0,
            uv = left ? [u1, v0, u0, v1] : [u0, v0, u1, v1];
          h.quad([-0.33, 0, 0.02], [0.33, 0, 0.02], [0.33, 0.85, 0.02], [-0.33, 0.85, 0.02], uv).pop();
        }
      }
      if (++n % 60 === 0) yield;
    }
}
/** A board on two posts at the kerb, for whoever drives towards dir */
function sign(ctx, s, dir, rect, w = 3.4, up = 2.3) {
  const lat = -dir * (half(s, -dir) + 0.7 + w / 2),
    f = path.frame(s, lat, 0, dir > 0 ? 0 : PI),
    g = land(f.elements[12], f.elements[14])[0],
    h = (w * rect.h) / rect.w,
    m = ctx.chunks.at(s).at(f),
    foot = min(0, g - path.y(s)) - 0.3;
  if (inAir(s, 5)) return;
  m.set('#6a7076', 0, 0.3);
  for (const x of [-w * 0.32, w * 0.32]) m.cyl(x, foot, -0.12, 0.06, 0.06, up + h - foot, 7);
  m.set('#3c4248', 0.02).quad([w / 2, up, -0.05], [-w / 2, up, -0.05], [-w / 2, up + h, -0.05], [w / 2, up + h, -0.05]);
  m.set('#ffffff', 0.85, 0, 1).sign(rect, 0, up, 0.04, w, h);
}

// ---------------------------------------------------------------- houses
/** An old wooden house: planks below, plaster above, a tiled roof with deep eaves. Its front looks at local +z */
function house(
  ctx,
  s,
  m,
  f,
  { w = 9, d = 7, h = 2.9, two = false, lit = [0], roof = 'tiles', lamp = true, seed = 0, wallc = '#7b7060' } = {},
) {
  const A = ART,
    r = rng(seed * 97 + 5);
  m.at(f);
  m.set('#4e4a46').box(0, -0.9, 0, w + 0.5, 1.15, d + 0.5, 'd');
  const y0 = 0.25,
    wallAt = (y, hh, ww, dd, col) => {
      m.set(col, 0, 0.02).box(0, y, 0, ww, hh, dd, 'dt');
    };
  wallAt(y0, h, w, d, wallc);
  m.set('#ffffff', 0, 0, 8);
  for (const [z, turn] of [
    [d / 2 + 0.03, 0],
    [-d / 2 - 0.03, PI],
  ])
    m.move(0, 0, z, turn).sign(A.plank, 0, y0, 0, w, 1).pop();
  for (const x of [-1, 1])
    m.move((x * w) / 2 + x * 0.03, 0, 0, (x * PI) / 2)
      .sign(A.plank, 0, y0, 0, d, 1)
      .pop();
  // timbers of the frame on the sides and the back
  m.set('#33241a');
  for (const x of [-1, 1]) {
    for (const z of [-0.5, -0.17, 0.17, 0.5]) m.box((x * w) / 2 + x * 0.04, y0 + 1, z * (d - 0.1), 0.08, h - 1, 0.14, 'd');
    m.box((x * w) / 2 + x * 0.04, y0 + h * 0.72, 0, 0.08, 0.13, d, 'd');
  }
  for (let x = -w / 2 + 0.1; x <= w / 2; x += (w - 0.2) / 4) m.box(x, y0 + 1, -d / 2 - 0.04, 0.14, h - 1, 0.08, 'd');
  // the front in bays of about two metres: paper windows with a lamp behind, or shutters
  const n = max(2, round(w / 2.4)),
    bw = (w - 0.4) / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.2 + bw * (i + 0.5),
      on = lit.includes(i);
    m.set('#ffffff', on ? 1.5 : 0, 0, on ? 1 : 8).sign(on ? A.shoji[(i + seed) % 3] : A.shut, x, y0 + 0.35, d / 2 + 0.07, bw - 0.18, 2);
  }
  m.set('#2a1d14');
  for (let i = 0; i <= n; i++) m.box(-w / 2 + 0.2 + bw * i, y0, d / 2 + 0.08, 0.14, h, 0.12, 'd');
  // a veranda under the eaves
  m.set('#4a3626', 0, 0.12).box(0, y0 - 0.08, d / 2 + 0.55, w - 0.3, 0.12, 1, '');
  for (const x of [-1, 1])
    if (r() < 0.6)
      m.set('#ffffff', 1.1, 0, 1)
        .move((x * w) / 2 + x * 0.05, 0, 0, (x * PI) / 2)
        .sign(A.small, -d * 0.2, y0 + 1.1, 0, 0.9, 0.9)
        .pop();
  let top = y0 + h,
    rw = w,
    rd = d;
  const slope = (W, Dd, y, rise, over) => {
    const X = W / 2 + over,
      Z = Dd / 2 + over;
    for (const z of [1, -1]) {
      const q = [
        [z > 0 ? -X : X, y - 0.12, z * Z],
        [z > 0 ? X : -X, y - 0.12, z * Z],
        [z > 0 ? X : -X, y + rise, 0],
        [z > 0 ? -X : X, y + rise, 0],
      ];
      m.set('#ffffff', 0, 0.25, 8).quad(...q, A[roof].uv);
      m.set('#1d1714').quad(q[1], q[0], [q[0][0], q[0][1] - 0.16, q[0][2]], [q[1][0], q[1][1] - 0.16, q[1][2]]);
      m.quad(...[q[1], q[0], q[3], q[2]].map(p => [p[0], p[1] - 0.16, p[2]]));
    }
    for (const x of [-1, 1]) {
      const g = [
        [(x * W) / 2, y, (x * Dd) / 2],
        [(x * W) / 2, y, (-x * Dd) / 2],
        [(x * W) / 2, y + rise * 0.97, 0],
      ];
      m.set(wallc).tri(...g);
    }
    m.set('#2d3340', 0, 0.3).box(0, y + rise - 0.08, 0, 2 * X, 0.3, 0.42, '');
  };
  if (two) {
    slope(w, d, top - 0.05, 0.75, 0.95);
    rw = w * 0.74;
    rd = d * 0.7;
    wallAt(top, 2.7, rw, rd, wallc);
    const k = 3;
    for (let i = 0; i < k; i++) {
      const on = r() < 0.4;
      m.set('#ffffff', on ? 1.35 : 0, 0, on ? 1 : 8).sign(
        on ? A.shoji[i % 3] : A.shut,
        -rw / 2 + (rw * (i + 0.5)) / k,
        top + 0.95,
        rd / 2 + 0.05,
        rw / k - 0.3,
        1.25,
      );
    }
    top += 2.7;
  }
  slope(rw, rd, top, roof === 'thatch' ? rd * 0.62 : rd * 0.3, 0.9);
  if (lamp) {
    // a bulb at the door
    m.set('#ffe2ae', 5).box(w * 0.28, 2.55, d / 2 + 0.5, 0.16, 0.2, 0.16, '');
    halo(ctx, s, f, w * 0.28, 2.65, d / 2 + 0.6, 1.1, WARM, 0.4);
    const q = world3(f, w * 0.28, 2.5, d / 2 + 1.2);
    lampAt(ctx, s, q.x, q.y, q.z, { reach: 13, power: 1.05 });
  }
  // light falls out onto the ground in front
  if (lit.length)
    ctx.glows
      .at(s)
      .at(f)
      .set(lin('#ff9c48'), 0.1, 0, 1)
      .quad([-w / 2, 0.06, d / 2 + 5], [w / 2, 0.06, d / 2 + 5], [w / 2, 0.06, d / 2], [-w / 2, 0.06, d / 2]);
}
/** A storehouse with thick white walls */
function store(ctx, s, m, f) {
  m.at(f).set('#4a4744').box(0, -0.8, 0, 5.8, 1.1, 7.2, 'd').set('#b9b4a8', 0.01).box(0, 0.3, 0, 5.4, 4.6, 6.8, 'dt');
  m.set('#20242c').box(0, 0.3, 3.42, 5.42, 1.2, 0.06, '').box(0, 0.3, -3.42, 5.42, 1.2, 0.06, '');
  for (const x of [-2.72, 2.72]) m.box(x, 0.3, 0, 0.06, 1.2, 6.8, '');
  m.set('#2a221c').box(0, 0.4, 3.46, 1.5, 2.2, 0.1, '').box(0, 3.4, 3.46, 0.8, 0.8, 0.1, '');
  for (const z of [1, -1]) {
    const q = [
      [-3.2 * z, 4.9, 4 * 0 + z * 3.2],
      [3.2 * z, 4.9, z * 3.2],
      [3.2 * z, 4.9, z * 3.2],
      [-3.2 * z, 4.9, z * 3.2],
    ];
    m.set('#ffffff', 0, 0.25, 8).quad(
      [-3.3 * z, 4.8, z * 3.9],
      [3.3 * z, 4.8, z * 3.9],
      [3.3 * z, 6.7, 0],
      [-3.3 * z, 6.7, 0],
      ART.tiles.uv,
    );
    m.set('#1d1714').quad([3.3 * z, 4.7, z * 3.9], [-3.3 * z, 4.7, z * 3.9], [-3.3 * z, 6.6, 0], [3.3 * z, 6.6, 0]);
  }
  m.set('#b9b4a8', 0.01);
  for (const x of [-2.7, 2.7]) m.tri([x, 4.85, x > 0 ? 3.4 : -3.4], [x, 4.85, x > 0 ? -3.4 : 3.4], [x, 6.6, 0]);
}
/** A gate before a shrine: two posts, a lintel that curves up, a beam under it */
function torii(m, w, h, col = '#a8321e', emit = 0.03) {
  m.set(col, emit, 0.1);
  for (const x of [-1, 1]) m.bar([x * (w / 2 + 0.16), -0.4, 0], [x * w * 0.46, h, 0], 0.3, 8);
  m.box(0, h * 0.74, 0, w * 1.12, 0.26, 0.2, '').box(0, h * 0.74 + 0.2, 0, 0.34, h * 0.26, 0.12, '');
  const y = x => h + 0.05 + 0.035 * x * x * (4.5 / w);
  for (let i = -4; i < 4; i++) {
    const x0 = (i / 4) * w * 0.74,
      x1 = ((i + 1) / 4) * w * 0.74;
    m.set(col, emit, 0.1).bar([x0, y(x0), 0], [x1, y(x1), 0], 0.28);
    m.set('#1c1a1e', 0, 0.2).bar([x0, y(x0) + 0.22, 0], [x1, y(x1) + 0.22, 0], 0.34);
  }
  m.set('#1c1a1e');
  for (const x of [-1, 1]) m.cyl(x * (w / 2 + 0.16), -0.4, 0, 0.24, 0.22, 0.8, 8, false);
  // the rope with its paper
  m.set('#c8b888', 0.04).tube(
    [-1, -0.5, 0, 0.5, 1].map(x => [x * w * 0.44, h * 0.7 - (1 - x * x) * 0.32, 0.14]),
    0.06,
    5,
  );
  m.set('#f4f0e4', 0.12);
  for (const x of [-0.5, 0, 0.5]) m.box(x * w * 0.44, h * 0.7 - 0.95 + x * x * 0.3, 0.16, 0.16, 0.5, 0.02, '');
}
/** A stone lantern with a flame in it */
function lantern(ctx, s, m, f, x, z, on = true) {
  m.at(f).set('#77736a', 0, 0.03);
  m.cyl(x, -0.2, z, 0.3, 0.24, 0.35, 6).cyl(x, 0.15, z, 0.11, 0.11, 0.85, 6, false).cyl(x, 1, z, 0.2, 0.28, 0.14, 6);
  m.set(on ? '#ffb45a' : '#2a2620', on ? 3.4 : 0).box(x, 1.14, z, 0.28, 0.28, 0.28, 'dt');
  m.set('#6b675f').cyl(x, 1.42, z, 0.42, 0.06, 0.3, 6);
  if (on) {
    halo(ctx, s, f, x, 1.3, z + 0.2, 0.9, '#ffa04a', 0.5);
    const p = world3(f, x, 1.35, z + 0.4);
    lampAt(ctx, s, p.x, p.y, p.z, { color: '#ffa04a', reach: 8, power: 0.8 });
  }
}

// ---------------------------------------------------------------- what stands where
function shrine(ctx, s, side, back, big) {
  // by the road: the gate, steps or a path, the little house with a light
  const f = path.faceRoad(s, side * (half(s, side) + 1.5), 0),
    m = ctx.chunks.at(s);
  m.at(f).move(0, big ? -0.1 : 0.05, 0);
  torii(m, big ? 4.2 : 3, big ? 4.6 : 3.4, big ? '#b8341e' : '#77736a', big ? 0.05 : 0);
  m.pop();
  const h = path.faceRoad(s, side * (half(s, side) + 1.5 + back), 0),
    y = big ? 0.3 : land(h.elements[12], h.elements[14])[0] - path.y(s);
  h.elements[13] += y;
  const n = max(4, round(abs(y) / 0.24));
  if (!big)
    for (let i = 0; i < n; i++)
      m.at(f)
        .set(i % 2 ? '#6a665e' : '#5f5b54', 0, 0.04)
        .box(0, (y * i) / n - 0.7, -1 - ((back - 3) * i) / n, 2, 0.95, back / n + 0.5, 'd');
  else
    m.at(f)
      .set('#5f5c50', 0, 0.04)
      .box(0, -0.5, -back / 2, 1.8, 0.62, back, 'd');
  m.at(h).set('#5a5650').box(0, -0.8, 0, 3.4, 1.2, 3.2, 'd');
  m.set('#5b3a22').box(0, 0.4, 0, 2.2, 1.9, 2, 'd');
  m.set('#ffffff', 1.3, 0, 1).sign(ART.small, 0, 0.75, 1.03, 1.2, 1.1);
  m.set('#2c3a34', 0, 0.2);
  for (const z of [1, -1]) m.quad([-1.9 * z, 2.1, z * 1.9], [1.9 * z, 2.1, z * 1.9], [1.5 * z, 3.4, 0], [-1.5 * z, 3.4, 0]);
  for (const x of [1, -1]) m.tri([x * 1.8, 2.15, x * 1.7], [x * 1.8, 2.15, -x * 1.7], [x * 1.5, 3.35, 0]);
  m.set('#c89a3a', 0.1).box(0, 3.35, 0, 3.3, 0.16, 0.2, '');
  lantern(ctx, s, m, h, -1.9, 2.4);
  lantern(ctx, s, m, h, 1.9, 2.4);
  lantern(ctx, s, m, f, big ? 3.2 : 2.5, -0.7);
}
const D0 = PLACE.dam[0],
  D1 = PLACE.dam[1],
  FOOT = 33;
/** The dam: a wall of concrete 600 m long, lit from below on the valley's side, the road along its top */
function* dam(ctx) {
  const N = 40,
    P = (s, lat, y) => {
      const p = path.pos(s, lat, 0);
      return [p.x, y, p.z];
    },
    rows = 9,
    spill = s => s > 7850 && s < 7970;
  for (let i = 0; i < N; i++) {
    const a = D0 - 16 + ((D1 - D0 + 32) * i) / N,
      b = D0 - 16 + ((D1 - D0 + 32) * (i + 1)) / N,
      m = ctx.chunks.at(a).at(M4()),
      up = half((a + b) / 2, -1) + 1.4,
      dn = half((a + b) / 2, 1) + 1.4;
    // the lake's side
    m.set('#77746f', 0, 0.05).quad(P(b, -up, LAKE - 3), P(a, -up, LAKE - 3), P(a, -up, HIGH + 1.05), P(b, -up, HIGH + 1.05));
    // parapets, both faces and the top
    for (const [x0, x1] of [
      [-up, -up + 0.45],
      [dn - 0.45, dn],
    ]) {
      m.set('#a19c92', 0.01, 0.05);
      m.quad(P(b, x0, HIGH + 1.05), P(a, x0, HIGH + 1.05), P(a, x1, HIGH + 1.05), P(b, x1, HIGH + 1.05));
      if (x0 < 0) m.quad(P(a, x1, HIGH - 0.1), P(b, x1, HIGH - 0.1), P(b, x1, HIGH + 1.05), P(a, x1, HIGH + 1.05));
      else m.quad(P(b, x0, HIGH - 0.1), P(a, x0, HIGH - 0.1), P(a, x0, HIGH + 1.05), P(b, x0, HIGH + 1.05));
    }
    m.set('#6a675f');
    for (const [x0, x1] of [
      [-up + 0.45, -half(a, -1)],
      [half(a, 1), dn - 0.45],
    ])
      m.quad(P(a, x0, HIGH - 0.02), P(a, x1, HIGH - 0.02), P(b, x1, HIGH - 0.02), P(b, x0, HIGH - 0.02));
    // the valley's side in rows, brighter towards its foot where the lamps stand; darker streaks where water has run
    const lat = y => dn + (y > HIGH - 7 ? 0 : (HIGH - 7 - y) * 0.8);
    for (let k = 0; k < rows; k++) {
      const y = q => HIGH + 1.05 - (q === 0 ? 0 : 8 + ((HIGH - 7 - FOOT) * (q - 1)) / (rows - 1)),
        yt = y(k),
        yb = y(k + 1),
        cor = (s, q) => {
          const v = y(q),
            t = max(0, HIGH - v) / (HIGH - FOOT),
            spots = (0.5 + 0.5 * cos(((s - D0) / 63) * 2 * PI)) ** 2.4, // pools of light from the lamps at its foot, dark between
            mid = Math.exp(-(((s - (D0 + D1) / 2) / 210) ** 2)),
            e = (0.05 + 0.35 * t * t + (0.18 + 1.75 * t ** 0.8) * spots + 0.1 * (k === 0)) * (0.35 + 0.85 * mid),
            stain = 0.82 + 0.18 * sin(s * 0.9) * sin(s * 0.37 + q);
          m.set(
            lin(spill(s) ? '#a39c8a' : '#968f80').map((c, j) => c * stain * [1.2, 0.98, 0.68][j]),
            e,
            0.04,
          );
          const p = P(s, lat(v), v);
          return m.vert(...p, 0, 0.6, -0.8);
        },
        i0 = cor(b, k + 1),
        i1 = cor(a, k + 1),
        i2 = cor(a, k),
        i3 = cor(b, k);
      m.i.push(i1, i0, i3, i1, i3, i2);
      if (k) {
        // the joint between two rows of concrete, dark
        const v = y(k),
          at = q => lat(q) + 0.12;
        m.set('#1d1a1c', 0, 0).quad(P(a, at(v - 0.6), v - 0.6), P(b, at(v - 0.6), v - 0.6), P(b, at(v), v), P(a, at(v), v));
      }
    }
    if (i % 5 === 4) yield;
  }
  // five gates in the middle: piers, and a thin sheet of water down the face
  const m = ctx.chunks.at(7900);
  for (let i = 0; i <= 5; i++) {
    const s = 7850 + i * 24,
      w = half(s, 1) + 1.4;
    m.at(path.frame(s, 0, 0))
      .set('#8d877a', 0.07, 0.05)
      .box(w + 1.6, -13, 0, 3.4, 14, 3, '');
    if (i < 5) {
      m.at(M4());
      const lt = y => w + 0.3 + (y > HIGH - 7 ? 0 : (HIGH - 7 - y) * 0.8);
      for (let k = 0; k < 6; k++) {
        const y0 = HIGH - 8 - k * 9,
          y1 = y0 - 9;
        m.set('#cfe0ea', 0.12 + 0.07 * k, 0.4).quad(
          P(s + 8, lt(y1), y1),
          P(s + 16, lt(y1), y1),
          P(s + 16, lt(y0), y0),
          P(s + 8, lt(y0), y0),
        );
      }
    }
  }
  yield;
  // two gate houses on the lake's side, windows lit
  for (const s of [7866, 7954]) {
    const f = path.faceRoad(s, -(half(s, -1) + 4.6), 0);
    m.at(f)
      .set('#77746f', 0, 0.05)
      .box(0, -12, 0, 8, 12.1, 6, 'd')
      .set('#a39d90', 0.02, 0.05)
      .box(0, 0, 0, 7, 5.2, 5, 'd')
      .set('#6a665e')
      .box(0, 5.2, 0, 7.8, 0.4, 5.8, '');
    for (const x of [-2, 0, 2]) m.set('#ffffff', 1.35, 0, 1).sign(ART.small, x, 2.1, 2.54, 1.3, 1.7);
    m.set('#ffffff', 0.9, 0, 1);
    if (s < 7900) m.sign(ART.dam, 0, 4.05, 2.55, 4.6, 1.05);
    const g = path.faceRoad(s, -(half(s, -1) + 7.7), 0); // the same towards the lake
    for (const x of [-2, 0, 2]) {
      m.at(g).move(x, 0, 0, PI).set('#ffffff', 1.2, 0, 1).sign(ART.small, 0, 2.1, -0.5, 1.3, 1.7).pop();
    }
    const p = world3(f, 0, 3, -3);
    gleams.push([p.x, p.y, p.z, 1, lin('#ffc070')]);
  }
  // lamps along the parapet, on the lake's side: a row of lights in the water
  for (let s = D0 + 10, i = 0; s < D1; s += 34, i++) {
    if (abs(s - 7910) < 30 && i % 2) continue;
    const lat = -(half(s, -1) + 1.15),
      f = path.faceRoad(s, lat, 0),
      q = ctx.chunks.at(s).at(f);
    q.set('#4d4a4e', 0, 0.3)
      .cyl(0, 1, 0, 0.09, 0.06, 3.9, 7, false)
      .cyl(0, 1.02, 0, 0.18, 0.13, 0.4, 7)
      .cyl(0, 4.85, 0, 0.12, 0.26, 0.12, 8);
    q.set('#ffe2ae', 5.5).cyl(0, 4.97, 0, 0.21, 0.25, 0.42, 8).set('#4d4a4e').cyl(0, 5.39, 0, 0.32, 0.03, 0.22, 8);
    halo(ctx, s, f, 0, 5.15, 0.05, 1.7, WARM, 0.55);
    const p = world3(f, 0, 5.1, 0.3);
    lampAt(ctx, s, p.x, p.y, p.z, { reach: 21, power: 1.5, down: 0.3, gleam: 1.1 });
  }
  yield;
  // the tower in the water where the lake is let out, a red lamp on its head
  {
    const p = path.pos(8080, -46, 0),
      f = M4().makeRotationY(0.3).setPosition(p.x, LAKE, p.z);
    m.at(f)
      .set('#8f897c', 0.02, 0.05)
      .cyl(0, -12, 0, 4.4, 4.2, 20, 14)
      .set('#6c675d')
      .cyl(0, 8, 0, 5, 5, 0.6, 14)
      .set('#a39d90', 0.03)
      .cyl(0, 8.6, 0, 3.2, 3.2, 3.4, 12)
      .set('#3d4550', 0, 0.3)
      .cyl(0, 12, 0, 3.9, 0.2, 2, 12);
    for (let i = 0; i < 6; i++)
      m.move(sin(i * 1.05) * 3.22, 9.4, cos(i * 1.05) * 3.22, i * 1.05)
        .set('#ffffff', 1.3, 0, 1)
        .sign(ART.small, 0, 0, 0.03, 0.9, 1.4)
        .pop();
    m.set('#ff3a26', 5).cyl(0, 14, 0, 0.16, 0.16, 0.3, 6);
    // a footbridge to it
    m.at(M4()).set('#7d8288', 0, 0.3);
    const a = P(8080, -(half(8080, -1) + 1.4), HIGH + 0.2),
      b = [p.x, LAKE + 8.3, p.z];
    m.bar(a, b, 0.5);
    for (const o of [0.9]) m.bar([a[0], a[1] + o, a[2]], [b[0], b[1] + o, b[2]], 0.06);
    gleams.push([p.x, LAKE + 10, p.z, 0.9, lin('#ffb868')], [p.x, LAKE + 14.2, p.z, 0.6, lin('#ff3a26')]);
  }
  // the power house at its foot, where the river comes out: a lit hall
  {
    const p = path.pos(8010, half(8010, 1) + 68, 0),
      f = M4()
        .makeRotationY(PI)
        .setPosition(p.x, FOOT + 1.5, p.z);
    m.at(f).building(0, -3, 0, 46, 13, 14, { wall: '#8a8272', style: 3, seed: 0.42, bright: 1.7, cw: 4, fh: 10, roof: '#4a4a50' });
    for (let i = -2; i <= 2; i++) {
      m.at(f)
        .set('#5a5d62')
        .cyl(i * 10, 10, -10, 0.12, 0.08, 7, 6, false)
        .set('#fff0cc', 6)
        .box(i * 10, 17, -10, 0.9, 0.3, 0.4, '');
      halo(ctx, 8010, f, i * 10, 17, -10.5, 5, '#ffdca0', 0.5);
    }
  }
  sign(ctx, D1 + 30, -1, ART.way.lake);
}
/** The red bridge over an arm of the lake */
function* bridge(ctx) {
  const [a, b] = PLACE.inlet,
    A = a - 3,
    B = b + 3,
    n = 14,
    RED = '#c23a22',
    X = HALF + 1.1,
    hgt = t => 15 * 4 * t * (1 - t) - 1.5,
    m = ctx.chunks.at((a + b) / 2).at(M4()),
    P = (t, lat, y) => {
      const p = path.pos(A + (B - A) * t, lat, y);
      return [p.x, p.y, p.z];
    };
  for (const sd of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const t = i / n,
        q = (i + 1) / n;
      m.set(RED, 0.05, 0.25).bar(P(t, sd * X, hgt(t)), P(q, sd * X, hgt(q)), 0.62);
      m.set(RED, 0.04, 0.25).bar(P(t, sd * X, 1.0), P(q, sd * X, 1.0), 0.13);
      m.bar(P(t, sd * X, 0.55), P(q, sd * X, 0.55), 0.09);
      // the deck's edge beam
      const e = [P(t, sd * (X + 0.4), -1.5), P(q, sd * (X + 0.4), -1.5), P(q, sd * (X + 0.4), 0.05), P(t, sd * (X + 0.4), 0.05)];
      m.set('#a83420', 0.03, 0.2);
      sd < 0 ? m.quad(e[1], e[0], e[3], e[2]) : m.quad(...e);
      sd < 0 ? m.quad(...e) : m.quad(e[1], e[0], e[3], e[2]);
      m.set('#69655d').quad(
        ...(sd > 0
          ? [P(t, HALF, -0.01), P(t, X + 0.4, -0.01), P(q, X + 0.4, -0.01), P(q, HALF, -0.01)].reverse()
          : [P(t, -HALF, -0.01), P(t, -X - 0.4, -0.01), P(q, -X - 0.4, -0.01), P(q, -HALF, -0.01)]),
      );
      m.set(RED, 0.04, 0.2).bar(P(t, sd * X, -0.2), P(t, sd * X, max(1, hgt(t))), 0.12);
    }
    yield;
  }
  // ties between the two arches, and its lamps
  for (const t of [0.32, 0.44, 0.56, 0.68]) m.set(RED, 0.05, 0.2).bar(P(t, -X, hgt(t)), P(t, X, hgt(t)), 0.34);
  for (const i of [2, 5, 9, 12]) {
    const t = i / n,
      sd = i % 2 ? 1 : -1,
      p = P(t, sd * X, 3.1);
    m.set('#ffdca6', 5.5)
      .box(p[0], p[1], p[2], 0.34, 0.5, 0.34, '')
      .set('#3c2a24')
      .box(p[0], p[1] + 0.5, p[2], 0.5, 0.1, 0.5, '');
    halo(ctx, A + (B - A) * t, path.faceRoad(A + (B - A) * t, sd * X, 3.35), 0, 0, 0.1, 1.5, WARM, 0.55);
    lampAt(ctx, A + (B - A) * t, p[0], p[1], p[2], { reach: 18, power: 1.35, gleam: 1 });
  }
  // stone piers at both banks
  for (const s of [A, B])
    m.at(path.frame(s, 0, 0))
      .set('#6e685e', 0, 0.04)
      .box(0, -13, 0, 2 * X + 2.4, 12.9, 4.4, 'd')
      .at(M4());
}
/** The house on the shore: two floors of lit windows, lanterns, a pier with rowing boats */
function* inn(ctx) {
  const s = PLACE.inn,
    m = ctx.chunks.at(s),
    f = path.faceRoad(s - 4, -(half(s, -1) + 10.5), 0);
  house(ctx, s, m, f, { w: 19, d: 9, h: 3.2, two: true, lit: [1, 2, 3, 5, 6], seed: 7, wallc: '#8a7d68' });
  // its other face, towards the water, all windows
  m.at(f);
  for (let i = 0; i < 6; i++)
    m.move(-7.6 + i * 3.04, 0, -4.6, PI)
      .set('#ffffff', 1.4, 0, 1)
      .sign(ART.shoji[i % 3], 0, 0.7, 0, 2.7, 1.9)
      .pop();
  yield;
  // red paper lanterns under the eaves
  for (let i = 0; i < 6; i++) {
    const x = -7.5 + i * 3;
    m.at(f)
      .set('#ff5a34', 2.4)
      .cyl(x, 2.35, 5.6, 0.12, 0.22, 0.18, 8)
      .cyl(x, 2.53, 5.6, 0.22, 0.22, 0.24, 8, false)
      .cyl(x, 2.77, 5.6, 0.22, 0.12, 0.18, 8);
  }
  halo(ctx, s, f, 0, 2.6, 5.8, 5, '#ff6a3a', 0.22);
  {
    const p = world3(f, 0, 2.6, 6.4);
    lampAt(ctx, s, p.x, p.y, p.z, { color: '#ff8a4a', reach: 17, power: 1.3 });
  }
  const g = path.faceRoad(s + 13, -(half(s, -1) + 1.6), 0);
  m.at(g).set('#3a2a20').box(0, -0.2, 0, 0.2, 4.4, 0.2, 'd').set('#ffffff', 1.25, 0, 1).sign(ART.inn, 0.75, 1.1, 0.02, 1.2, 3, true);
  // down at the water: a pier, a lamp at its end, boats side by side
  let d = 18;
  for (; d < 70; d += 1) {
    const p = path.pos(s + 16, -(half(s, -1) + d));
    if (land(p.x, p.z)[0] < LAKE - 1.2) break;
  }
  const q = path.faceRoad(s + 16, -(half(s, -1) + d), 0);
  q.elements[13] = LAKE;
  m.at(q).set('#5c4734', 0, 0.12).box(0, 0.45, -4, 2, 0.14, 26, '');
  for (let z = -16; z < 9; z += 3.6) for (const x of [-0.9, 0.9]) m.set('#40312a').cyl(x, -1.6, z, 0.1, 0.1, 2.6, 6);
  for (let i = 0; i < 5; i++) boat(m, q, 2.4 + (i % 2) * 0.1, -14 + i * 3.1, ['#d8d2c2', '#3f7a8c', '#c8b040', '#d8d2c2', '#a8443a'][i]);
  m.at(q).set('#4d4a4e').cyl(-0.8, 0.6, -16.6, 0.06, 0.05, 2.9, 6, false).set('#ffe0a8', 5.5).box(-0.8, 3.45, -16.6, 0.28, 0.36, 0.28, '');
  halo(ctx, s, q, -0.8, 3.6, -16.5, 1.7, WARM, 0.6);
  const p = world3(q, -0.8, 3.5, -16.9);
  lampAt(ctx, s, p.x, p.y, p.z, { reach: 15, power: 1.2, gleam: 1.3 });
  const v = world3(f, 0, 2.5, -5);
  gleams.push([v.x, v.y, v.z, 1.5, lin('#ff9a50')], [v.x + 6, v.y, v.z + 3, 1, lin('#ffb868')]);
  yield;
}
function boat(m, f, x, z, col) {
  m.at(f).move(x, 0.05, z, PI / 2);
  const H = [
    [-1.7, 0.5],
    [-0.9, 0.66],
    [0.4, 0.68],
    [1.5, 0.42],
    [2, 0.05],
  ];
  for (let i = 0; i + 1 < H.length; i++)
    for (const sd of [-1, 1]) {
      const [a, w] = H[i],
        [b, v] = H[i + 1],
        q = [
          [sd * w * 0.6, -0.1, a],
          [sd * v * 0.6, -0.1, b],
          [sd * v, 0.42, b],
          [sd * w, 0.42, a],
        ];
      m.set(col, 0.015, 0.15);
      sd > 0 ? m.quad(q[1], q[0], q[3], q[2]) : m.quad(...q);
      m.set('#4a3a2c');
      sd > 0 ? m.quad(...q) : m.quad(q[1], q[0], q[3], q[2]);
    }
  for (const a of [-1.1, 0.3]) m.set('#6a5238').box(0, 0.24, a, 1.1, 0.06, 0.28, '');
  m.pop();
}
/** Where the road up the mountain will leave: a stretch of it, blocks, a board, amber lamps */
function mountain(ctx) {
  const s = PLACE.mountain,
    m = ctx.chunks.at(s),
    f = path.frame(s, half(s, 1), 0, -PI / 2); // local -z leads away from the lake road
  for (let i = 0; i < 6; i++) {
    const a = -i * 7.5 - 0.1,
      b = a - 7.5;
    m.at(f)
      .set(i % 2 ? '#3a3a44' : '#3e3e48', 0, 0.1)
      .quad([-3.4, 0.02, a], [3.4, 0.02, a], [3.4, 0.02, b], [-3.4, 0.02, b]);
    m.set('#8f8a7e')
      .quad([-3.2, 0.03, a - 1], [-3.06, 0.03, a - 1], [-3.06, 0.03, b], [-3.2, 0.03, b])
      .quad([3.06, 0.03, a - 1], [3.2, 0.03, a - 1], [3.2, 0.03, b], [3.06, 0.03, b]);
  }
  for (let i = -2; i <= 2; i++) {
    m.set(i % 2 ? '#e8b428' : '#d8d4c8', 0.02, 0.05).box(i * 1.5, 0, -9, 1.35, 0.85, 0.55, 'd');
    m.set('#ffa830', 3.6).cyl(i * 1.5, 0.85, -9, 0.09, 0.09, 0.16, 6);
  }
  m.set('#5a5f66').box(-1.5, 0, -9.5, 0.1, 2.1, 0.1, 'd').box(1.5, 0, -9.5, 0.1, 2.1, 0.1, 'd');
  m.set('#ffffff', 0.95, 0, 1).sign(ART.closed, 0, 1.25, -9.4, 3.4);
  // the board that names it, a lamp over the junction, red snow poles up the closed road
  m.at(f)
    .move(5.4, 0, -4.4, 0.35)
    .set('#6a7076')
    .cyl(0, 0, -0.1, 0.07, 0.07, 3.9, 7)
    .set('#ffffff', 0.9, 0, 1)
    .sign(ART.way.mountain, 0, 2.2, 0, 3.4)
    .pop();
  for (let i = 0; i < 4; i++)
    for (const x of [-3.9, 3.9])
      m.at(f)
        .set('#c8371f', 0.05)
        .cyl(x, 0, -14 - i * 8, 0.05, 0.05, 2.4, 5, false)
        .set('#ff5030', 1.2)
        .cyl(x, 2.1, -14 - i * 8, 0.055, 0.055, 0.12, 5, false);
  m.at(f)
    .set('#4d4a4e')
    .cyl(-5.2, 0, -5, 0.1, 0.07, 6.4, 7, false)
    .bar([-5.2, 6.3, -5], [-3.6, 6.6, -4], 0.07)
    .set('#ffe0a8', 6)
    .box(-3.6, 6.45, -4, 0.5, 0.12, 0.3, '');
  halo(ctx, s, f, -3.6, 6.4, -3.9, 1.8, WARM, 0.5);
  const p = world3(f, -3.6, 6.3, -4);
  lampAt(ctx, s, p.x, p.y, p.z, { reach: 24, power: 1.7, down: 0.6 });
}
/** Logs stacked beside the road, a saw shed with one lamp */
function yard(ctx) {
  const s = PLACE.yard,
    m = ctx.chunks.at(s),
    r = rng(12);
  for (const [q, d, n] of [
    [-24, 9, 5],
    [-9, 11, 6],
    [27, 10, 5],
  ]) {
    const f = path.faceRoad(s + q, half(s + q, 1) + d, 0);
    m.at(f);
    for (let row = 0; row < n; row++)
      for (let i = 0; i < n - row; i++) {
        const z = (i - (n - row) / 2) * 0.62,
          y = row * 0.54 + 0.3,
          rr = 0.27 + r() * 0.05;
        m.set(['#5b4433', '#4d3a2c', '#665040'][(r() * 3) | 0], 0, 0.03).bar([-3.6, y, z], [3.6, y, z], rr * 2, 7);
        for (const x of [-3.62, 3.62])
          m.move(x, y, z, (Math.sign(x) * PI) / 2)
            .set('#c29a66', 0.02)
            .cyl(0, 0, 0, 0, 0, 0.001, 3, false)
            .quad([-rr * 0.7, -rr * 0.7, 0], [rr * 0.7, -rr * 0.7, 0], [rr * 0.7, rr * 0.7, 0], [-rr * 0.7, rr * 0.7, 0])
            .pop();
      }
    for (const x of [-2.6, 2.6]) for (const z of [-1, 1]) m.set('#3a2e26').box(x, 0, z * (n * 0.33 + 0.1), 0.14, n * 0.5, 0.14, 'd');
  }
  const f = path.faceRoad(s + 9, half(s + 9, 1) + 15, 0);
  m.at(f).set('#ffffff', 0, 0, 8);
  for (const x of [-5, 0, 5]) m.set('#4a3a2c').box(x, 0, 3, 0.24, 4, 0.24, 'd');
  m.set('#ffffff', 0, 0, 8)
    .sign(ART.plank, 0, 0, -3, 10.4, 3.6)
    .set('#4d5560', 0, 0.2)
    .quad([-6, 3.7, 4.2], [6, 3.7, 4.2], [6, 5, -3.6], [-6, 5, -3.6])
    .set('#26221f')
    .quad([6, 3.6, 4.2], [-6, 3.6, 4.2], [-6, 4.9, -3.6], [6, 4.9, -3.6]);
  m.set('#6a6e74', 0, 0.3).cyl(-2, 0.9, 0, 0.7, 0.7, 0.05, 16).set('#7a5c3c').box(-2, 0.7, 0, 5, 0.2, 1, '');
  m.set('#ffe2ae', 6).box(0, 3.55, 2.6, 0.26, 0.2, 0.26, '');
  halo(ctx, s, f, 0, 3.6, 2.9, 1.8, WARM, 0.5);
  const p = world3(f, 0, 3.4, 3.4);
  lampAt(ctx, s, p.x, p.y, p.z, { reach: 24, power: 1.8, down: 0.2 });
}
/** Two machines and a bench at a bend, their light on the road and nothing else about */
function vending(ctx) {
  const s = PLACE.vending,
    f = path.faceRoad(s, half(s, 1) + 2.6, 0),
    m = ctx.chunks.at(s).at(f);
  m.set('#5f5c58').box(0, -0.7, 0, 6.4, 0.72, 2.4, 'd');
  [-0.62, 0.62].forEach((x, i) => {
    m.set(['#8a2018', '#1a3f7a'][i], 0.02, 0.3).box(x, 0.04, -0.2, 1.12, 1.98, 0.8, 'd');
    m.set('#ffffff', 1.9, 0, 1).sign(ART.machine[i], x, 0.06, 0.22, 1.1, 1.94);
  });
  m.set('#3f8a9a', 0.02, 0.2).box(-2.4, 0.4, -0.3, 1.8, 0.07, 0.42, '').box(-2.4, 0.75, -0.52, 1.8, 0.3, 0.05, '');
  for (const x of [-3.1, -1.7]) m.set('#4a4e54').box(x, 0, -0.3, 0.06, 0.4, 0.4, 'd');
  m.set('#4a4e54', 0, 0.2).cyl(1.75, 0, -0.2, 0.24, 0.26, 0.75, 9);
  // a little tin roof over them
  m.set('#56606a', 0, 0.2).box(0, 2.35, 0, 3.4, 0.08, 2, '');
  for (const x of [-1.6, 1.6]) m.box(x, 0, -0.85, 0.09, 2.4, 0.09, 'd');
  ctx.glows.at(s).at(f).set(lin('#cfe2ff'), 0.2, 0, 1).quad([-3.6, 0.07, 6.6], [3.6, 0.07, 6.6], [3.6, 0.07, 0], [-3.6, 0.07, 0]);
  halo(ctx, s, f, 0, 1.2, 0.5, 3, '#cfe0ff', 0.3);
  const p = world3(f, 0, 1.5, 1.6);
  lampAt(ctx, s, p.x, p.y, p.z, { color: '#d6e6ff', reach: 17, power: 2, down: 0 });
}
/** The village of Seoto: a dozen houses, one lamp each, the tofu maker already at work, a fire tower, a halt on the railway */
function* village(ctx) {
  const m = s => ctx.chunks.at(s),
    H = [
      // s, side, metres back, turn, options
      [10716, 1, 8, 0.1, { w: 10, lit: [1], roof: 'thatch', h: 2.7, d: 8 }],
      [10742, -1, 9, -0.06, { w: 9, lit: [], two: true }],
      [10770, 1, 6.5, 0, { w: 9, lit: [2], two: true }],
      [10800, -1, 5.5, 0.04, { w: 11, lit: [0, 1] }],
      [10806, 1, 11, -0.1, { w: 8, lit: [] }],
      [10884, -1, 6, 0, { w: 9, lit: [1], two: true }],
      [10902, 1, 6.5, 0.05, { w: 12, lit: [2, 3], roof: 'thatch', d: 8.5 }],
      [10944, -1, 8, -0.1, { w: 9, lit: [0], two: true }],
      [10956, 1, 9, 0, { w: 9, lit: [] }],
      [11010, -1, 6.5, 0.08, { w: 10, lit: [1, 2] }],
      [11022, 1, 6, 0, { w: 8.5, lit: [0], two: true }],
      [11068, -1, 9, 0, { w: 9, lit: [] }],
      [11216, 1, 7.5, 0.05, { w: 10, lit: [2], two: true }],
      [11248, -1, 8, -0.05, { w: 11, lit: [1], roof: 'thatch', d: 8 }],
      [11300, 1, 9, 0.1, { w: 9, lit: [0] }],
      [11352, -1, 7, 0, { w: 9, lit: [] }],
    ];
  let i = 0;
  for (const [s, side, back, turn, o] of H) {
    const d = o.d || 7,
      f = path.faceRoad(s, side * (half(s, side) + back + d / 2), 0.0);
    f.elements[13] -= 0.05;
    if (turn) f.multiply(M4().makeRotationY(turn));
    house(ctx, s, m(s), f, { ...o, seed: ++i, lamp: i % 3 !== 1, wallc: ['#7b7060', '#6c6457', '#857a68'][i % 3] });
    yield;
  }
  // white storehouses behind two of them, hedges and persimmon trees along the road
  store(ctx, 10790, m(10790), path.faceRoad(10782, 21, -0.1));
  store(ctx, 10960, m(10960), path.faceRoad(10966, -22, -0.1));
  const r = rng(31);
  for (let s = 10706; s < 11400; s += 6.5)
    for (const side of [-1, 1]) {
      if (r() < 0.55 || abs(s - PLACE.tofu) < 16 || abs(s - PLACE.cross) < 34) continue;
      const f = path.faceRoad(s, side * (half(s, side) + 1.6), 0);
      if (r() < 0.55) {
        // a fence of planks with a little roof of its own
        m(s).at(f).set('#ffffff', 0.05, 0, 8).sign(ART.plank, 0, -0.05, 0.05, 6.4, 1.25).sign(ART.plank, 0, -0.05, -0.05, 6.4, 1.25, true);
        m(s).set('#2a1d14').box(0, 1.2, 0, 6.5, 0.1, 0.22, '');
      } else m(s).at(f).set('#5d574e').box(0, -0.1, 0, 6, 1.1, 0.3, 'd').set('#333a46').box(0, 1, 0, 6.2, 0.14, 0.5, '');
    }
  yield;
  // the tofu maker's: open to the road, lit white, steam over the roof
  {
    const s = PLACE.tofu,
      f = path.faceRoad(s, -(half(s, -1) + 6), -0.05),
      k = m(s);
    house(ctx, s, k, f, { w: 10.5, d: 7.4, h: 3.1, two: true, lit: [], seed: 3, lamp: false, wallc: '#8b8069' });
    k.at(f).set('#ffffff', 1.55, 0, 1).sign(ART.counter, -0.6, 0.5, 3.86, 7.4, 2.35);
    k.set('#6b4a2c', 0, 0.1).box(-0.6, 0.2, 4.35, 7.6, 0.85, 0.7, 'd');
    k.set('#ffffff', 0.85, 0, 1).sign(ART.noren, -0.6, 2.2, 4.9, 4.4, 0.95, true);
    k.set('#ffffff', 1.15, 0, 1).sign(ART.tofu, 0, 3.42, 4.98, 7.2, 1.5);
    k.set('#4a3626').box(0, 3.36, 4.9, 7.5, 0.08, 0.14, '');
    k.set('#ffb45a', 3)
      .cyl(4.3, 1.75, 4.7, 0.16, 0.3, 0.2, 9)
      .cyl(4.3, 1.95, 4.7, 0.3, 0.3, 0.42, 9, false)
      .cyl(4.3, 2.37, 4.7, 0.3, 0.16, 0.2, 9);
    halo(ctx, s, f, 4.3, 2.15, 5, 1.4, '#ffa04a', 0.5);
    // crates and a small delivery bicycle's place by the wall
    for (let q = 0; q < 4; q++) k.set(q % 2 ? '#3f7a8c' : '#b84a34', 0.01, 0.1).box(-5.4, -0.05 + q * 0.32, 4.6, 0.9, 0.3, 0.62, '');
    ctx.glows.at(s).at(f).set(lin('#ffd9a0'), 0.26, 0, 1).quad([-5.5, 0.1, 11.4], [5, 0.1, 11.4], [4, 0.1, 4], [-5, 0.1, 4]);
    // steam from the vat, out of a flue in the roof, thinning as it rises
    for (let q = 0; q < 5; q++) {
      const g = ctx.glows
        .at(s)
        .at(f)
        .move(2.6 + q * 0.35, 6.6 + q * 1.3, -1.2, 0.4 * q);
      g.set([0.5, 0.56, 0.7], 0.2 - q * 0.03, 0, 1)
        .quad(
          [-1 - q * 0.45, -0.9 - q * 0.3, 0],
          [1 + q * 0.45, -0.9 - q * 0.3, 0],
          [1 + q * 0.45, 0.9 + q * 0.3, 0],
          [-1 - q * 0.45, 0.9 + q * 0.3, 0],
        )
        .pop();
    }
    const p = world3(f, -0.6, 2.4, 6.2);
    lampAt(ctx, s, p.x, p.y, p.z, { color: '#ffe0b0', reach: 21, power: 2.3, down: 0 });
  }
  yield;
  // the store on the corner with its board, a post box, a machine
  {
    const s = 10984,
      f = path.faceRoad(s, half(s, 1) + 5.4, -0.05),
      k = m(s);
    house(ctx, s, k, f, { w: 8, d: 6.4, lit: [], seed: 9, two: true, lamp: false });
    k.at(f).set('#ffffff', 1.05, 0, 1).sign(ART.shop, 0, 3.05, 4.3, 5, 1.3, false);
    k.set('#ffffff', 1.7, 0, 1).sign(ART.machine[0], -2.9, 0, 3.9, 1.05, 1.9);
    k.set('#8a2018', 0.02, 0.3).box(-2.9, 0, 3.5, 1.1, 1.92, 0.7, 'd');
    k.set('#c8281c', 0.04, 0.3).cyl(3.4, 0, 5.2, 0.2, 0.2, 1.1, 10).cyl(3.4, 1.1, 5.2, 0.24, 0.02, 0.18, 10);
    halo(ctx, s, f, -2.9, 1.1, 4.3, 2, '#d8e4ff', 0.3);
    const p = world3(f, -2, 1.6, 5.4);
    lampAt(ctx, s, p.x, p.y, p.z, { color: '#e4ecff', reach: 13, power: 1.3, down: 0 });
  }
  yield;
  // the fire tower: four legs of steel, a roof, a bell, one red lamp
  {
    const s = 11096,
      f = path.faceRoad(s, half(s, 1) + 6.5, 0),
      k = m(s).at(f);
    for (let q = 0; q < 5; q++) {
      const w0 = 1.45 - q * 0.17,
        w1 = 1.45 - (q + 1) * 0.17,
        y0 = q * 2.5,
        y1 = y0 + 2.5;
      for (let c = 0; c < 4; c++) {
        const a = (c * PI) / 2 + PI / 4,
          b = a + PI / 2,
          pt = (w, y, t) => [sin(t) * w * 1.41, y, cos(t) * w * 1.41];
        k.set('#7c8288', 0.01, 0.3)
          .bar(pt(w0, y0, a), pt(w1, y1, a), 0.11)
          .bar(pt(w0, y0, a), pt(w1, y1, b), 0.05)
          .bar(pt(w1, y1, a), pt(w1, y1, b), 0.07);
      }
    }
    k.set('#5a5048').box(0, 12.5, 0, 2, 0.1, 2, '');
    for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) k.set('#7c8288').box(x, 12.6, z, 0.07, 2.2, 0.07, '');
    k.set('#3b4450', 0, 0.2)
      .cyl(0, 14.8, 0, 1.8, 0.1, 0.95, 4)
      .set('#8a6a34', 0.02, 0.5)
      .cyl(0, 13.6, 0, 0.3, 0.16, 0.5, 10)
      .set('#ff3a26', 4.5)
      .cyl(0, 15.7, 0, 0.12, 0.12, 0.24, 6);
    halo(ctx, s, f, 0, 15.8, 0.1, 1.3, '#ff3a26', 0.4);
    yield;
  }
  sign(ctx, 10560, 1, ART.way.chuo);
  sign(ctx, 11560, -1, ART.way.lake);
}
/** The fields: sheds, greenhouses lit for the flowers in them, a bus stop, farms at the foot of the hills */
function* fields(ctx, a, b) {
  const r = rng(80 + a),
    m = s => ctx.chunks.at(s),
    on = s => s >= a && s < b;
  for (const [s, side, back, n, col] of [
    [11680, 1, 60, 3, '#ffb060'],
    [12120, -1, 84, 4, '#ffa850'],
    [12640, 1, 48, 3, '#ffc070'],
    [12960, -1, 70, 3, '#ffb060'],
  ])
    if (on(s))
      for (let i = 0; i < n; i++) {
        const f = path.frame(s, side * (half(s) + back + i * 9), 0),
          k = m(s).at(f),
          R = 3.4,
          rows = 7,
          len = 38;
        k.set('#3b3a36').box(0, -1, 0, 7.6, 0.75, len + 1, 'd');
        for (let z = 0; z < 8; z++)
          for (let q = 0; q < rows; q++) {
            const t0 = (q / rows) * PI,
              t1 = ((q + 1) / rows) * PI,
              z0 = -len / 2 + (len * z) / 8,
              z1 = z0 + len / 8,
              e = (0.2 + 0.42 * sin((t0 + t1) / 2)) * (0.75 + 0.35 * sin(z * 2.1 + i));
            k.set(lin(col), e, 0.2).quad(
              [cos(t0) * R, sin(t0) * R - 0.3, z1],
              [cos(t0) * R, sin(t0) * R - 0.3, z0],
              [cos(t1) * R, sin(t1) * R - 0.3, z0],
              [cos(t1) * R, sin(t1) * R - 0.3, z1],
            );
          }
        for (let z = 0; z <= 8; z++)
          for (let q = 0; q < rows; q++) {
            const t0 = (q / rows) * PI,
              t1 = ((q + 1) / rows) * PI,
              zz = -len / 2 + (len * z) / 8;
            k.set('#4a4a48').bar([cos(t0) * 3.45, sin(t0) * 3.45 - 0.3, zz], [cos(t1) * 3.45, sin(t1) * 3.45 - 0.3, zz], 0.08);
          }
        for (const e of [-1, 1])
          for (let q = 0; q < rows; q++) {
            const t0 = (q / rows) * PI,
              t1 = ((q + 1) / rows) * PI,
              z = (e * len) / 2,
              A = [cos(t0) * R, sin(t0) * R - 0.3, z],
              B = [cos(t1) * R, sin(t1) * R - 0.3, z];
            k.set(lin(col), 0.4);
            e > 0 ? k.tri([0, -0.3, z], A, B) : k.tri([0, -0.3, z], B, A);
          }
        halo(ctx, s, path.faceRoad(s, side * (half(s) + back + i * 9 - 4), 0), 0, 1.4, 0, 15, col, 0.055);
        yield;
      }
  // sheds of tin and planks at the edge of a field
  for (const [s, side, back] of [
    [11530, -1, 14],
    [11830, -1, 11],
    [12470, 1, 16],
    [12790, -1, 12],
    [10590, 1, 15],
  ])
    if (on(s)) {
      const f = path.faceRoad(s, side * (half(s) + back), -0.35),
        k = m(s).at(f);
      k.set('#4a4744')
        .box(0, -0.9, 0, 6, 1, 5, 'd')
        .set('#ffffff', 0, 0, 8)
        .sign(ART.plank, 0, 0, 2.2, 5.4, 2.6)
        .sign(ART.plank, 0, 0, -2.2, 5.4, 2.6, true);
      for (const x of [-1, 1])
        k.move(x * 2.7, 0, 0, (x * PI) / 2)
          .sign(ART.plank, 0, 0, 0, 4.4, 2.6)
          .pop();
      k.set('#6a4a3a', 0, 0.15)
        .quad([-3.2, 2.5, 2.9], [3.2, 2.5, 2.9], [3.2, 3.5, -2.9], [-3.2, 3.5, -2.9])
        .set('#26201c')
        .quad([3.2, 2.45, 2.9], [-3.2, 2.45, 2.9], [-3.2, 3.45, -2.9], [3.2, 3.45, -2.9]);
      k.set('#2a1d14').box(0.6, 0, 2.24, 1.6, 2.1, 0.06, '');
      if (s === 12470 || s === 11830) {
        k.set('#ffe2ae', 5.5).box(-1.6, 2.2, 2.5, 0.16, 0.2, 0.16, '');
        halo(ctx, s, f, -1.6, 2.3, 2.6, 1.1, WARM, 0.3);
        const p = world3(f, -1.6, 2.2, 3);
        lampAt(ctx, s, p.x, p.y, p.z, { reach: 13, power: 1.1 });
      }
    }
  yield;
  // farms at the foot of the hills: one window, one lamp, and their light in the water
  for (let s = Math.ceil(a / 130) * 130; s < b; s += 130)
    for (const side of [-1, 1]) {
      const d = 215 + r() * 90,
        q = s + r() * 100;
      if (r() < 0.3 || q > b || q > L - TUN - 60 || q < 10560 || abs(q - PLACE.cross) < 60) continue;
      const f = path.faceRoad(q, side * d, -0.2);
      house(ctx, q, m(q), f, { w: 9 + r() * 4, d: 7, lit: [(r() * 3) | 0], two: r() < 0.4, seed: (q % 50) | 0, lamp: false });
      m(q).at(f).set('#ffe2ae', 7).box(6.4, 4.4, 4, 0.4, 0.3, 0.4, '').set('#4d4a4e').cyl(6.4, 0, 3.9, 0.07, 0.07, 4.4, 5, false);
      halo(ctx, q, f, 6.4, 4.5, 4.2, 4.2, WARM, 0.4);
      yield;
    }
  // the bus stop
  if (on(11604)) {
    const s = 11604,
      f = path.faceRoad(s, -(half(s, -1) + 2.6), 0),
      k = m(s).at(f);
    k.set('#5f5c58').box(0, -0.8, 0, 5, 0.85, 3, 'd').set('#ffffff', 0, 0, 8).sign(ART.plank, 0, 0.05, -1.2, 4, 2.3);
    for (const x of [-1, 1])
      k.move(x * 2, 0, -0.3, (-x * PI) / 2)
        .sign(ART.plank, 0, 0.05, 0, 1.8, 2.3, true)
        .pop();
    k.set('#59636d', 0, 0.2)
      .quad([-2.5, 2.35, 1.2], [2.5, 2.35, 1.2], [2.5, 2.7, -1.5], [-2.5, 2.7, -1.5])
      .set('#2a2624')
      .quad([2.5, 2.3, 1.2], [-2.5, 2.3, 1.2], [-2.5, 2.65, -1.5], [2.5, 2.65, -1.5]);
    k.set('#5a4330').box(0, 0.45, -0.8, 3.2, 0.08, 0.45, '');
    k.set('#d8ecff', 5).box(0, 2.28, -0.6, 1, 0.06, 0.12, '');
    halo(ctx, s, f, 0, 1.6, 0.4, 2.4, '#cfe4ff', 0.22);
    k.set('#6a7076').cyl(3.1, -0.4, 1, 0.05, 0.05, 2.6, 6).set('#ffffff', 0.6, 0, 1).sign(ART.bus, 3.1, 1.2, 1.07, 0.85, 1.5, true);
    const p = world3(f, 0, 2.1, 0.3);
    lampAt(ctx, s, p.x, p.y, p.z, { color: '#d8e8ff', reach: 13, power: 1.3, down: 0.1 });
  }
  if (on(PLACE.vending)) vending(ctx);
  if (on(PLACE.grove)) {
    const s = PLACE.grove,
      f = path.faceRoad(s, -(half(s, -1) + 25), 0);
    m(s).at(f).set('#1a2818', 0, 0, 0, 0.25).cyl(0, -1.4, 0, 19, 15, 1.7, 20);
    shrine(ctx, s, -1, 22, true);
  }
  // reeds and a scarecrow or two
  for (const s of [11760, 12240, 12880])
    if (on(s)) {
      const f = path.faceRoad(s, (half(s) + 9) * (s === 12240 ? -1 : 1), 0),
        k = m(s).at(f);
      k.set('#6a5238')
        .box(0, -1.2, 0, 0.08, 2.9, 0.08, 'd')
        .box(0, 0.95, 0, 1.6, 0.07, 0.07, '')
        .set('#b8a888', 0.02)
        .box(0, 0.35, 0, 0.62, 0.75, 0.24, '')
        .cyl(0, 1.2, 0, 0.15, 0.15, 0.28, 8)
        .set('#8a7048')
        .cyl(0, 1.45, 0, 0.42, 0.04, 0.26, 10);
    }
  sign(ctx, L - TUN - 90, 1, ART.way.chuo);
}
/** Boulders in the river, a footbridge over it, a hut with a light on the other bank */
function* gorge(ctx, a, b) {
  const r = rng(640),
    m = s => ctx.chunks.at(s);
  for (let s = max(a, 8420); s < min(b, 10250); s += 9) {
    const p = path.pos(s, 0),
      [d0] = toRiver(p.x, p.z);
    for (let k = 0; k < 2; k++) {
      const q = path.pos(s + r() * 9, d0 + (r() - 0.5) * 24),
        [d, t] = toRiver(q.x, q.z);
      if (d > 14 || r() < 0.35) continue;
      const g = new THREE.IcosahedronGeometry(1, 0);
      m(s)
        .at(
          M4()
            .makeRotationY(r() * 6)
            .setPosition(q.x, riverY(t) - 0.2, q.z),
        )
        .set(r() < 0.5 ? '#4a4a50' : '#57565a', 0, 0.12)
        .push(M4().makeScale(1 + r() * 1.6, 0.6 + r() * 0.9, 0.9 + r() * 1.3))
        .geo(g)
        .pop();
      g.dispose();
    }
    if (((s / 9) | 0) % 12 === 0) yield;
  }
  if (a <= 9330 && b > 9330) {
    // the footbridge: two cables, planks, a lamp at either end
    const s = 9330,
      p0 = path.pos(s, half(s, 1) + 11, 0),
      d = 58,
      p1 = path.pos(s, half(s, 1) + 11 + d, 0),
      y = path.y(s) - 0.2,
      k = m(s).at(M4()),
      P = (t, o, up) => {
        const x = p0.x + (p1.x - p0.x) * t,
          z = p0.z + (p1.z - p0.z) * t,
          a_ = path.at(s).a;
        return [x + sin(a_) * o, y - 2.4 * 4 * t * (1 - t) * 0.5 + up, z - cos(a_) * o];
      },
      N = 16;
    for (let i = 0; i < N; i++) {
      const t = i / N,
        q = (i + 1) / N;
      for (const o of [-0.7, 0.7]) {
        k.set('#3a3a40', 0, 0.2)
          .bar(P(t, o, 0), P(q, o, 0), 0.07)
          .bar(P(t, o, 1.1), P(q, o, 1.1), 0.05)
          .bar(P(t, o, 0), P(t, o, 1.1), 0.03);
      }
      k.set('#5a4634', 0, 0.06).quad(P(t + 0.004, -0.7, 0.05), P(q - 0.004, -0.7, 0.05), P(q - 0.004, 0.7, 0.05), P(t + 0.004, 0.7, 0.05));
      k.quad(P(q - 0.004, -0.7, 0.0), P(t + 0.004, -0.7, 0.0), P(t + 0.004, 0.7, 0.0), P(q - 0.004, 0.7, 0.0));
    }
    for (const t of [0, 1])
      for (const o of [-0.85, 0.85]) {
        const q = P(t, o, -1);
        k.set('#5a4634').bar(q, [q[0], q[1] + 3.6, q[2]], 0.2);
      }
    const e = P(0, -0.85, 2.4);
    k.set('#ffe0a8', 5).box(e[0], e[1], e[2], 0.26, 0.34, 0.26, '');
    lampAt(ctx, s, e[0], e[1], e[2], { reach: 15, power: 1.2 });
    // the hut across the river
    const f = path.faceRoad(s + 6, half(s, 1) + 11 + d + 7, 0);
    f.elements[13] = y - 0.4;
    house(ctx, s, k, f, { w: 7, d: 5.4, lit: [0, 1], seed: 4, roof: 'thatch' });
    k.at(f).set('#4a4642').box(0, -8, 0, 8, 7.4, 6.4, 'd');
  }
  yield;
}
/** The two old houses near the city's tunnel, the last lamps before the forest */
function* forest(ctx) {
  for (const [s, side, o] of [
    [556, -1, { w: 11, lit: [1, 2], roof: 'thatch', d: 8 }],
    [642, 1, { w: 9, lit: [0], two: true }],
    [606, -1, { w: 8, lit: [] }],
  ]) {
    const f = path.faceRoad(s, side * (half(s, side) + 9), 0);
    f.elements[13] = path.y(s - 6) - 0.1;
    house(ctx, s, ctx.chunks.at(s), f, { ...o, seed: s % 40 });
    yield;
  }
  yard(ctx);
  yield;
  sign(ctx, 470, 1, ART.way.lake);
  sign(ctx, 900, -1, ART.way.shinjuku);
  yield;
}
/** Blocks across both ends, there in an event only */
function gates(mat) {
  const m = new Mesher();
  for (const [s, way] of [
    [TUN - 40, -1],
    [L - TUN + 40, 1],
  ])
    for (let i = -3; i <= 3; i++) {
      m.at(path.frame(s + way * 0.5, i * 2.15, 0));
      m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 2, 0.85, 0.6, '');
      m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
    }
  const o = m.mesh(mat);
  o.visible = false;
  return o;
}

// ---------------------------------------------------------------- putting it up
const PARTS = [
    [TUN, 1500],
    [1500, 3000],
    [3000, 4700],
    [4700, 6200],
    [6200, 7560],
    [7560, 8800],
    [8800, 10460],
    [10460, 11440],
    [11440, 12400],
    [12400, L - TUN],
  ],
  // where no tree may stand: [s, side, metres to either side, how far out]
  OPEN = [
    [PLACE.inn, -1, 40, 40],
    [PLACE.mountain, 1, 9, 60],
    [PLACE.shrine, -1, 5, 26],
    [PLACE.yard, 1, 46, 32],
    [9330, 1, 24, 90],
    [600, -1, 62, 19],
    [642, 1, 18, 19],
  ];
let laid = new Set(),
  far = [];
/** May a tree or grass grow there? */
function free(x, z, y, d, s, side) {
  if (s > 10440 && s < L - TUN - 60) {
    if (d < 1) return s > PLACE.village[1] && abs(s - PLACE.cross) > 20 && pad(s, side)[0] < 0.2 && y > -1.6;
    return (
      side < 0 &&
      abs(s - PLACE.grove) < 17 &&
      d > 13 &&
      d < 37 &&
      hypot(s - PLACE.grove, (d - 25) * 1.1) < 16 &&
      (abs(s - PLACE.grove) > 3.6 || d > 28)
    );
  }
  if (inAir(s, d < 12 ? 6 : -4) && d < (s > 7000 ? 120 : 30)) return false;
  x -= ZERO[0];
  z -= ZERO[1];
  if (y < LAKE + 1.4 && z > 14 && x > 2540) return false; // in the lake
  if (z < 14 && z > -90 && x > 2890 && x < 3680 && s > D0 - 80 && s < D1 + 60 && y > 40) return false; // on the dam
  const [w, t] = z < 60 && x > 2600 ? toRiver(x + ZERO[0], z + ZERO[1]) : [1e3, 0];
  if (w < 15 && y < riverY(t) + 4) return false;
  if (d > 1 && TUBES.some(([a, b]) => (abs(s - a) < 9 || abs(s - b) < 9) && d < 11)) return false;
  // a clear view to the lake here and there: no trees on the water's side but in clumps
  if (s > 3080 && s < D0 && side < 0 && d > 4 && d < 60 && sin(s / 57) + 0.6 * sin(s / 23) < 0.55) return false;
  if (s > D1 - 20 && s < 8790 && side > 0 && d < 110 && d > 4) return false; // the dam, seen from below
  if (s > D1 && s < 10300 && side > 0 && d < 30 && d > 4 && sin(s / 41) < 0.2) return false;
  return !OPEN.some(([q, k, l, out]) => k === side && abs(s - q) < l && d < out && d > 0.6);
}
const DRESS = {
  surface: SURFACE,
  parts: PARTS,
  next: nextPart,
  open: () => true, // it has edges of its own
  lamps: [],
  *first(ctx) {
    begin2();
    paint(ctx.atlas);
    yield;
    ctx.art = plantArt();
    yield;
    ctx.group.add(buildSky(), lakeSheet(), paddySheet(), riverSheet());
    yield;
  },
  *part(ctx, a, b) {
    const add = (o, s, near = 0) => {
      o.userData.near = near;
      ctx.group.add(o);
    };
    yield* ground(add, a, b, laid);
    yield* verge(add, a, b);
    yield* plant(add, a, b, 700 + a, free);
    yield* poles(ctx, a, b);
    yield* rails(ctx, a, b);
    for (const [p, q, jp] of TUBES) if (p >= a && p < b) yield* tube(ctx, p, q, jp);
    const has = s => s >= a && s < b;
    if (a <= TUN) yield* forest(ctx);
    if (has(PLACE.shrine)) shrine(ctx, PLACE.shrine, -1, 15, false);
    if (has(PLACE.inn)) yield* inn(ctx);
    if (has(PLACE.mountain)) mountain(ctx);
    if (has(PLACE.inlet[0])) yield* bridge(ctx);
    if (has(PLACE.dam[0])) yield* dam(ctx);
    if (has(3190)) sign(ctx, 3190, -1, ART.way.shinjuku);
    if (has(3230)) sign(ctx, 3260, 1, ART.way.lake);
    if (has(9100)) sign(ctx, 9100, 1, ART.way.village);
    if (b > 8420 && a < 10250) yield* gorge(ctx, a, b);
    if (has(PLACE.village[0])) yield* village(ctx);
    if (b > 10460) yield* fields(ctx, a, b);
  },
  done(w, ctx) {
    const shut = gates(ctx.mat),
      rail = crossing(w);
    w.group.add(shut, rail.group);
    w.rms.push(water('paddy'));
    w.mats.push(...rail.mats);
    w.owns.push(ctx.art, rail.tex);
    w.gone = () => {
      gleams.length = 0;
      far = [];
      laid = new Set();
      rail.quiet();
    };
    const sphere = new THREE.Vector3(),
      last = new THREE.Vector3(1e9, 0, 0),
      best = [];
    const take = list => {
      for (const o of list) if (o.isMesh && o.frustumCulled && !o.userData.always) far.push(o);
      last.x = 1e9;
    };
    take(w.group.children);
    w.added = take;
    w.live.update = (dt, t, info) => {
      shut.visible = !road.open();
      rail.update(dt, t, info);
      const c = info.cam.position;
      if (c.distanceToSquared(last) < 400) return;
      last.copy(c);
      // what lies far off is not drawn: grass goes first, then the woods, then the ground
      for (const o of far) {
        const g = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere),
          s = o.isInstancedMesh ? o.boundingSphere || g : g;
        sphere.copy(s.center);
        o.visible = sphere.distanceTo(c) - s.radius < (o.userData.near || (o.isInstancedMesh ? 760 : 1500));
      }
      // the ten nearest lamps that lie on the water, the strong ones first
      best.length = 0;
      for (const q of gleams) best.push([hypot(q[0] - c.x, q[2] - c.z) / q[3], q]);
      best.sort((p, q) => p[0] - q[0]);
      for (let i = 0; i < 10; i++) {
        const q = best[i]?.[1],
          v = GLEAM.uGleam.value[i];
        q ? v.set(q[0], q[1], q[2], q[3]) : v.set(0, -999, 0, 0);
        if (q) GLEAM.uGleamCol.value[i].set(...q[4]).multiplyScalar(2.2);
      }
    };
  },
};
function begin2() {
  laid = new Set();
  gleams.length = 0;
  far = [];
}
/** The steps that build it: js/worlds.js takes one a frame */
export const tamaSteps = () => {
  begin();
  return farSteps(PLACES[TAMA], DRESS);
};
/** Its shaders on small pieces, for the start of the campaign */
export function tamaSample() {
  const g = sample(PLACES[TAMA], DRESS),
    geo = g.children[0].geometry;
  for (const m of [...landSample(), ...railSample()]) {
    const o = m.isObject3D ? m : new THREE.Mesh(geo, m);
    o.frustumCulled = false;
    g.add(o);
  }
  return g;
}
