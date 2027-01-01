// Mt Kurokami (di 10): what stands along the toll road. The road and its two long tunnels are made by js/districts/far.js from
// js/kurokami.js, the ground, woods, grass and snow by js/districts/kurokami-land.js. Here: the toll gate, lamps, rails and
// boards, the hot spring town with its steam and its red bridge, the look-out, the summit, and the road to the coast (js/districts/skyline.js).
import { THREE, Atlas, U, GLSL, lin, rng } from '../kit.js';
import { Mason } from '../mason.js';
import { TUN } from '../road.js';
import { PLACES } from '../places.js';
import { KUROKAMI, PLACE, AT, path, half, road, drift, begin, nextPart } from '../kurokami.js';
import { farSteps, sample } from './far.js';
import { HEAVEN } from './tama-land.js';
import {
  land,
  lie,
  wall,
  pad,
  inAir,
  PADS,
  ground,
  verge,
  plant,
  plantArt,
  freshGround,
  river,
  onRiver,
  riverY,
  toRiver,
  flakes,
  steam,
  landSample,
  groundMaterial,
  hayAt,
  snowAt,
  onWay,
  MOUTH,
} from './kurokami-land.js';
import { SNOWSIDE } from '../skyline.js';
import { sideRoad, blocks, wayMaterials } from './skyline.js';

const { PI, sin, cos, abs, min, max, round } = Math,
  L = path.len,
  WARM = '#ffbe74',
  SODIUM = '#ffa040',
  HIGH = s => round((700 + path.y(s)) / 10) * 10, // metres over the sea, as the boards have it
  M4 = () => new THREE.Matrix4();
/** A quick toll road: a double yellow line where nobody may overtake, white edges. At the top snow, two darker tracks in it */
const W0 = PLACE.white.toFixed(1),
  W1 = (L - TUN - 4).toFixed(1),
  SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w-.16,w-.13,al), paint=0.; vec3 pc=vec3(.62,.60,.57); float lanes=step(al,w-.4);
      alb*=.92+.16*n1; float wear=band(al,1.3,.34)+band(al,2.95,.34); alb*=1.-.17*min(wear,1.)*lanes; float seam=band(mod(s,42.),0.,.035)*lanes; alb*=1.-.35*seam;
      float mid=max(band(lat,-.13,.055),band(lat,.13,.055)), edge=band(al,4.5,.075); paint=max(mid,edge); paint*=.45+.55*smoothstep(.2,.55,n2+.3*n1); alb=mix(alb,mix(pc,vec3(.72,.44,.07),step(al,1.)),clamp(paint,0.,1.)*.85);
      alb=mix(alb,vec3(.09,.088,.09)*(.6+.6*n2),walk);
      float up=smoothstep(${W0}-60.,${W0}+170.,s)*(1.-smoothstep(${W1}-14.,${W1},s)), fringe=smoothstep(${W0}-260.,${W0}+30.,s)*(1.-smoothstep(${W1}-14.,${W1},s)); float drifted=n1*.6+n2*.4;
      float track=max(1.-smoothstep(.2,.46,abs(al-1.3)),1.-smoothstep(.2,.46,abs(al-2.95)))*smoothstep(.12,.4,.25+drifted);
      float own=max(up*(1.-track*.86)*smoothstep(.0,.3,up*1.5-.5*drifted),fringe*smoothstep(w-2.3+1.9*drifted-1.1*fringe,w-.7+1.1*drifted-1.1*fringe,al)); own=clamp(own,0.,1.);
      alb=mix(alb,vec3(.105,.12,.165)*(.8+.4*n2),up*track*.6); alb=mix(alb,vec3(.33,.38,.55)*(.82+.24*n2+.1*(n3-.5)),own); paint*=1.-own;`,
  PUDDLE = ` snow=max(snow,own); pud=mix(pud,.75*track,up); pud*=1.-own;`;

// ---------------------------------------------------------------- pictures
let ART = null;
/** Everything that is painted, once, before anything is built with it */
function paint(atlas) {
  const A = (ART = {}),
    tile = (w, h, f) => atlas.draw(w, h, f),
    say = (c, t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size)),
    mid = (c, t, x, y, size, col) => say(c, t, round(x - Atlas.measure(t, size) / 2), y, size, col),
    r = rng(1021),
    board = (w, h, bg, rows, edge = '#e8e4da') =>
      tile(w, h, c => {
        c.fillStyle = edge;
        c.fillRect(0, 0, w, h);
        c.fillStyle = bg;
        c.fillRect(2, 2, w - 4, h - 4);
        for (const [t, y, size, col = '#ffffff'] of rows) mid(c, t, w / 2, y, size, col);
      });
  // a paper screen with a lamp behind it, some with somebody in the room
  const shoji = who =>
    tile(48, 40, c => {
      const g = c.createRadialGradient(20, 14, 3, 24, 18, 34);
      g.addColorStop(0, '#ffe9b8');
      g.addColorStop(0.5, '#f0ac58');
      g.addColorStop(1, '#a35a26');
      c.fillStyle = g;
      c.fillRect(0, 0, 48, 40);
      if (who) {
        c.fillStyle = 'rgba(72,30,14,.6)';
        const x = who === 1 ? 32 : 13;
        c.beginPath();
        c.arc(x, 21, 4.5, 0, 7);
        c.fill();
        c.fillRect(x - 7, 26, 15, 14);
        if (who === 2) c.fillRect(27, 32, 14, 2);
      }
      c.fillStyle = '#59331b';
      for (let x = 6; x < 48; x += 6) c.fillRect(x, 0, 1, 34);
      for (let y = 6; y < 34; y += 7) c.fillRect(0, y, 48, 1);
      c.fillStyle = '#2c180e';
      for (const x of [0, 23, 46]) c.fillRect(x, 0, 2, 40);
      c.fillRect(0, 0, 48, 2);
      c.fillRect(0, 34, 48, 6);
    });
  A.shoji = [shoji(0), shoji(1), shoji(2), shoji(0)];
  A.dark = tile(48, 40, c => {
    c.fillStyle = '#2b3246';
    c.fillRect(0, 0, 48, 40);
    c.fillStyle = '#3b4560';
    c.fillRect(3, 3, 18, 14);
    c.fillStyle = '#1c1512';
    for (const x of [0, 12, 23, 35, 46]) c.fillRect(x, 0, 2, 40);
    for (const y of [0, 17, 34]) c.fillRect(0, y, 48, 3);
  });
  A.plank = tile(96, 48, c => {
    for (let x = 0; x < 96; x += 5) {
      c.fillStyle = ['#7d5a42', '#6d5038', '#8a6248', '#62462f'][(r() * 4) | 0];
      c.fillRect(x, 0, 5, 48);
      c.fillStyle = '#2c1c12';
      c.fillRect(x, 0, 1, 48);
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = 'rgba(16,9,6,.4)';
      c.fillRect(r() * 96, r() * 48, 1, 4 + r() * 12);
    }
    c.fillStyle = '#20140d';
    c.fillRect(0, 23, 96, 2);
  });
  A.tiles = tile(128, 64, c => {
    c.fillStyle = '#343b4b';
    c.fillRect(0, 0, 128, 64);
    for (let y = 0; y < 64; y += 5)
      for (let x = 0; x < 128; x += 5) {
        const v = 0.75 + r() * 0.5;
        c.fillStyle = `rgb(${50 * v},${58 * v},${78 * v})`;
        c.fillRect(x, y, 4, 4);
        c.fillStyle = '#8492b0';
        c.fillRect(x, y, 1, 2);
        c.fillStyle = '#141822';
        c.fillRect(x, y + 4, 5, 1);
      }
  });
  A.stones = tile(96, 48, c => {
    c.fillStyle = '#26232a';
    c.fillRect(0, 0, 96, 48);
    for (let y = 0; y < 48; y += 8)
      for (let x = (y / 8) % 2 ? -7 : 0; x < 96; x += 14) {
        const v = 78 + r() * 44;
        c.fillStyle = `rgb(${v},${v * 0.97},${v * 1.02})`;
        c.fillRect(x + 1, y + 1, 12, 6);
        c.fillStyle = `rgba(255,255,255,.12)`;
        c.fillRect(x + 1, y + 1, 12, 1);
      }
  });
  const plate = (name, en, bg = '#25130c', ink = '#ffe2a4') =>
    tile(144, 44, c => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 144, 44);
      c.strokeStyle = ink;
      c.strokeRect(2.5, 2.5, 139, 39);
      mid(c, name, 72, 5, 24, ink);
      mid(c, en, 72, 30, 12, ink);
    });
  A.inns = [
    plate('旅館 雪代', 'Yukishiro inn'),
    plate('旅館 山吹屋', 'Yamabukiya', '#3a1a10', '#ffd27a'),
    plate('湯宿 霧の音', 'Kirinone', '#141c2c', '#e6ecff'),
    plate('旅館 松風', 'Matsukaze', '#17251a', '#f2eec8'),
  ];
  A.shops = [
    plate('温泉まんじゅう', 'Hot spring buns', '#7a1d14', '#fff0cf'),
    plate('喫茶 ゆげ', 'Coffee Yuge', '#1d4a48', '#ffe9b8'),
    plate('射的', 'Shooting gallery', '#8a3a12', '#fff3d0'),
    plate('スナック 夜霧', 'Snack Yogiri', '#3a164e', '#ffc4e6'),
  ];
  A.bath = tile(192, 56, c => {
    c.fillStyle = '#1a1210';
    c.fillRect(0, 0, 192, 56);
    c.strokeStyle = '#d8a850';
    c.strokeRect(3.5, 3.5, 185, 49);
    mid(c, '共同浴場 黒髪の湯', 96, 9, 24, '#ffe6ac');
    mid(c, 'Public bath, open all night', 96, 37, 12, '#e8c078');
  });
  A.noren = tile(96, 40, c => {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#1f3f78';
      c.fillRect(i * 24 + 1, 0, 22, 40 - (i % 2) * 2);
    }
    say(c, 'ゆ', 33, 3, 32, '#f6f2e6');
  });
  A.curtain = tile(64, 32, c => {
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#7a2a1c';
      c.fillRect(i * 21 + 1, 0, 20, 32 - (i % 2) * 2);
    }
    c.fillStyle = '#f3e3bc';
    c.beginPath();
    c.arc(32, 14, 8, 0, 7);
    c.fill();
    c.fillStyle = '#7a2a1c';
    c.beginPath();
    c.arc(32, 14, 5, 0, 7);
    c.fill();
  });
  A.window = tile(96, 48, c => {
    // a shop front: shelves, boxes, somebody behind the counter
    c.fillStyle = '#ffe9b6';
    c.fillRect(0, 0, 96, 48);
    c.fillStyle = '#c98f52';
    c.fillRect(0, 30, 96, 18);
    for (let y = 6; y < 28; y += 8)
      for (let x = 4; x < 60; x += 7) {
        c.fillStyle = ['#b8382a', '#e8c05a', '#3a6a7a', '#f4efe0', '#7a4a2a'][(r() * 5) | 0];
        c.fillRect(x, y, 5, 5);
      }
    c.fillStyle = '#fbf8f0';
    c.fillRect(70, 18, 13, 13);
    c.fillStyle = '#c58c64';
    c.fillRect(73, 10, 7, 8);
    c.fillStyle = '#2a1c1a';
    c.fillRect(72, 8, 9, 4);
    c.fillStyle = '#3a2216';
    for (const x of [0, 31, 63, 94]) c.fillRect(x, 0, 2, 48);
    c.fillRect(0, 0, 96, 2);
  });
  A.garage = tile(192, 40, c => {
    c.fillStyle = '#f0ece0';
    c.fillRect(0, 0, 192, 40);
    c.fillStyle = '#c4341f';
    c.fillRect(0, 0, 192, 5);
    c.fillRect(0, 35, 192, 5);
    mid(c, '黒髪自動車整備', 96, 6, 24, '#1c2a52');
  });
  A.bay = tile(96, 64, c => {
    // the open door of the workshop: a lamp, tools on the wall, a car on the lift
    c.fillStyle = '#e9e2c6';
    c.fillRect(0, 0, 96, 64);
    c.fillStyle = '#b9b094';
    c.fillRect(0, 44, 96, 20);
    c.fillStyle = '#5a6a7a';
    c.fillRect(4, 8, 34, 22);
    for (let i = 0; i < 18; i++) {
      c.fillStyle = ['#d8d4c8', '#c4341f', '#e8b02c', '#2a2a30'][i % 4];
      c.fillRect(6 + (i % 6) * 5, 10 + ((i / 6) | 0) * 7, 3, 5);
    }
    c.fillStyle = '#8a2a20';
    c.fillRect(46, 26, 44, 9);
    c.fillRect(54, 19, 24, 8);
    c.fillStyle = '#26324a';
    c.fillRect(57, 21, 18, 6);
    c.fillStyle = '#1c1c22';
    c.fillRect(50, 33, 9, 7);
    c.fillRect(77, 33, 9, 7);
    c.fillStyle = '#e8b02c';
    c.fillRect(64, 36, 6, 26);
    c.fillStyle = '#ffffff';
    c.fillRect(8, 2, 80, 3);
  });
  const machine = (top, col, drinks) =>
    tile(40, 72, c => {
      c.fillStyle = col;
      c.fillRect(0, 0, 40, 72);
      c.fillStyle = '#f8fbff';
      c.fillRect(3, 13, 34, 32);
      mid(c, top, 20, 0, 12, '#ffffff');
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 5; x++) {
          c.fillStyle = drinks[(x * 5 + y * 3) % drinks.length];
          c.fillRect(6 + x * 6, 15 + y * 10, 4, 7);
        }
      c.fillStyle = '#1a1c24';
      c.fillRect(5, 56, 30, 10);
      c.fillStyle = '#ffd04a';
      c.fillRect(30, 49, 4, 4);
    });
  A.machine = [
    machine('あたたか', '#b8281e', ['#c9382a', '#e8b02c', '#7a4a2a', '#e8e4da']),
    machine('おでん', '#1f4f9a', ['#e8b02c', '#2a1a12', '#b8281e']),
  ];
  A.phone = tile(32, 56, c => {
    c.fillStyle = '#dff2ea';
    c.fillRect(0, 0, 32, 56);
    c.fillStyle = '#3f9a5a';
    c.fillRect(9, 18, 14, 17);
    c.fillStyle = '#163a22';
    c.fillRect(11, 20, 6, 4);
    c.fillStyle = '#8aa89c';
    c.fillRect(0, 38, 32, 2);
    c.fillStyle = '#4a5a58';
    for (const x of [0, 30]) c.fillRect(x, 0, 2, 56);
    c.fillRect(0, 0, 32, 3);
    c.fillRect(0, 52, 32, 4);
  });
  A.arrow = tile(28, 36, c => {
    c.fillStyle = '#f0ece0';
    c.fillRect(0, 0, 28, 36);
    c.fillStyle = '#c22a1e';
    for (let y = 0; y < 36; y++) c.fillRect(5 + (y < 18 ? y : 36 - y) * 0.75, y, 9, 1);
  });
  const BLUE = '#1c4f9c',
    BROWN = '#5a3520',
    YELLOW = '#f2c230',
    INK = '#16141c';
  A.gate = board(
    256,
    40,
    '#0b5a3c',
    [
      ['黒髪スカイライン', 4, 24],
      ['Kurokami Skyline toll road', 27, 12],
    ],
    '#e8e4da',
  );
  A.free = board(96, 40, '#c22a1e', [
    ['夜間無料', 3, 16],
    ['Free at night', 22, 12],
  ]);
  A.way = {
    onsen: board(160, 60, BROWN, [
      ['黒髪温泉', 5, 24],
      ['Kurokami Onsen', 32, 12],
      ['2 km', 45, 12],
    ]),
    top: board(160, 60, BLUE, [
      ['黒髪山 山頂', 5, 24],
      ['Summit', 32, 12],
      ['4 km', 45, 12],
    ]),
    lake: board(160, 60, BLUE, [
      ['奥多摩湖', 5, 24],
      ['Lake Okutama', 32, 12],
      ['3 km', 45, 12],
    ]),
    city: board(160, 60, BLUE, [
      ['新宿', 5, 24],
      ['Shinjuku', 32, 12],
      ['トンネル', 45, 12],
    ]),
    coast: board(160, 60, BLUE, [
      ['湘南海岸', 5, 24],
      ['Shonan coast', 32, 12],
      ['500 m', 45, 12],
    ]),
    coast1: board(160, 60, BLUE, [
      ['湘南海岸', 5, 24],
      ['Shonan coast', 32, 12],
      ['← 90 m', 45, 12],
    ]),
    coast2: board(160, 60, BLUE, [
      ['湘南海岸', 5, 24],
      ['Shonan coast', 32, 12],
      ['→ 60 m', 45, 12],
    ]),
    town: board(160, 60, BROWN, [
      ['黒髪温泉', 5, 24],
      ['Hot spring town', 32, 12],
      ['ようこそ', 45, 12],
    ]),
    view: board(160, 60, BROWN, [
      ['夜景展望所', 5, 24],
      ['Night view', 32, 12],
      ['200 m', 45, 12],
    ]),
  };
  const warn = (jp, en) =>
    board(
      128,
      60,
      YELLOW,
      [
        [jp, 7, 24, INK],
        [en, 38, 12, INK],
      ],
      INK,
    );
  A.warn = { ice: warn('路面凍結', 'Icy road ahead'), wind: warn('強風注意', 'Strong wind'), chain: warn('チェーン場', 'Fit chains here') };
  // the road down to the sea: tall and lit at its corners, with an arrow; and where it ends, both ways
  A.upright = ['→', '←'].map(a =>
    tile(56, 176, c => {
      c.fillStyle = '#e8e4da';
      c.fillRect(0, 0, 56, 176);
      c.fillStyle = BLUE;
      c.fillRect(2, 2, 52, 172);
      mid(c, '湘南', 28, 6, 24, '#ffffff');
      [...'海岸'].forEach((k, i) => mid(c, k, 28, 34 + i * 38, 36, '#ffffff'));
      mid(c, 'Shonan', 28, 115, 14, '#ffffff');
      mid(c, a, 28, 134, 32, '#ffd23c');
    }),
  );
  A.turn = tile(208, 72, c => {
    c.fillStyle = '#e8e4da';
    c.fillRect(0, 0, 208, 72);
    c.fillStyle = BLUE;
    c.fillRect(2, 2, 204, 68);
    say(c, '←', 8, 6, 24, '#ffffff');
    say(c, '新宿', 36, 6, 24, '#ffffff');
    say(c, 'Shinjuku', 36, 40, 12, '#ffffff');
    c.fillStyle = '#e8e4da';
    c.fillRect(97, 8, 2, 56);
    say(c, '奥多摩湖', 106, 8, 16, '#ffffff');
    say(c, 'Lake Okutama', 106, 40, 12, '#ffffff');
    say(c, '→', 176, 4, 24, '#ffffff');
  });
  A.bends = [1, 2, 3, 4, 5, 6].map(i =>
    board(96, 48, BROWN, [
      [`第${i}ヘアピン`, 5, 16],
      [`標高 ${HIGH(AT['h' + i] + 60)} m`, 27, 12],
    ]),
  );
  A.top = tile(192, 72, c => {
    c.fillStyle = '#3a2416';
    c.fillRect(0, 0, 192, 72);
    c.fillStyle = '#54361f';
    for (let y = 3; y < 72; y += 9) c.fillRect(2, y, 188, 5);
    mid(c, '黒髪山 山頂', 96, 9, 32, '#fff3d8');
    mid(c, `標高 ${HIGH(PLACE.park)} m`, 96, 49, 16, '#f0d8a8');
  });
  A.station = board(144, 36, '#d8d4c8', [
    ['黒髪山測候所', 3, 16, INK],
    ['Weather station', 21, 12, INK],
  ]);
  return A;
}

// ---------------------------------------------------------------- helpers
const world3 = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
/** A light at a place in the world, among the road's own by the s it stands at */
function lampAt(ctx, s, v, { color = WARM, reach = 16, power = 1, down = 0.5 } = {}) {
  ctx.lights.push({ s, x: v.x, y: v.y, z: v.z, r: reach, c: lin(color).map(q => q * power * 3), down });
}
/** A soft round glow, always there in clear air as well */
function halo(ctx, s, m, x, y, z, r, color, k) {
  ctx.glows
    .at(s)
    .at(m)
    .set(lin(color), k, 0, 1)
    .quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]);
}
const plumes = [], // steam: [x, y, z, width, height, how thick, colour]
  GOLD = [0.62, 0.42, 0.24],
  PALE = [0.3, 0.31, 0.4],
  puff = (v, w, h, a = 0.5, c = GOLD) => plumes.push([v.x, v.y, v.z, w, h, min(0.95, a * 1.5), c]);
/** A board on two posts at the kerb, for whoever drives towards dir */
function sign(ctx, s, dir, rect, w = 3.2, up = 2.1) {
  const lat = -dir * (half(s, -dir) + 0.8 + w / 2),
    f = path.frame(s, lat, 0, dir > 0 ? 0 : PI),
    g = land(f.elements[12], f.elements[14]).h,
    h = (w * rect.h) / rect.w,
    m = ctx.chunks.at(s).at(f),
    foot = min(0, g - path.y(s)) - 0.4;
  m.set('#6a7076', 0, 0.3);
  for (const x of [-w * 0.32, w * 0.32]) m.cyl(x, foot, -0.12, 0.06, 0.06, up + h - foot, 7);
  m.set('#3c4248', 0.02).quad([w / 2, up, -0.05], [-w / 2, up, -0.05], [-w / 2, up + h, -0.05], [w / 2, up + h, -0.05]);
  m.set('#ffffff', 0.85, 0, 1).sign(rect, 0, up, 0.04, w, h);
}
/** A sodium lamp on a bent steel post at the kerb */
function post(ctx, s, sd, { h = 7.6, power = 1.9, color = SODIUM, reach = 27 } = {}) {
  const lat = sd * (half(s, sd) + (wall(s, sd) > 0.8 ? 1.1 : 0.9)),
    f = path.faceRoad(s, lat, 0),
    m = ctx.chunks.at(s).at(f),
    foot = min(0, land(f.elements[12], f.elements[14]).h - path.y(s)) - 0.4;
  m.set('#4a4a58', 0, 0.3)
    .cyl(0, foot, 0, 0.13, 0.08, h - foot - 0.4, 7, false)
    .tube(
      [
        [0, h - 0.5, 0],
        [0, h - 0.05, 0.4],
        [0, h + 0.08, 1.9],
      ],
      0.05,
      5,
    );
  m.set('#2c2b3a').box(0, h - 0.02, 1.95, 0.34, 0.14, 0.8, '');
  m.set(
    lin(color).map(v => v * 0.8 + 0.2),
    6.5,
  ).quad([-0.14, h - 0.03, 1.6], [0.14, h - 0.03, 1.6], [0.14, h - 0.03, 2.3], [-0.14, h - 0.03, 2.3]);
  halo(ctx, s, f, 0, h - 0.05, 2, 1.5, color, 0.42);
  ctx.glows
    .at(s)
    .at(f)
    .set(lin(color), 0.075, 1)
    .cyl(0, 0.05, 1.95, 3.6, 0.16, h - 0.15, 12, false);
  lampAt(ctx, s, world3(f, 0, h - 0.15, 1.95), { color, reach, power, down: 0.9 });
}
/** A roof of tiles over a house w wide and d deep: two slopes, or hipped, with snow or none */
function roofOver(m, w, d, y, rise, over, hip = 0) {
  const X = w / 2 + over,
    Z = d / 2 + over,
    x = X - hip;
  for (const z of [1, -1]) {
    const q = [
      [z > 0 ? -X : X, y, z * Z],
      [z > 0 ? X : -X, y, z * Z],
      [z > 0 ? x : -x, y + rise, 0],
      [z > 0 ? -x : x, y + rise, 0],
    ];
    m.set('#ffffff', 0, 0.25, 8).quad(...q, ART.tiles.uv);
    m.set('#1d1714').quad(...[q[1], q[0], q[3], q[2]].map(p => [p[0], p[1] - 0.18, p[2]]));
    m.set('#2a211c').quad([q[0][0], y - 0.18, z * Z], [q[1][0], y - 0.18, z * Z], [q[1][0], y, z * Z], [q[0][0], y, z * Z]);
  }
  for (const k of [1, -1]) {
    if (hip) m.set('#39415a', 0, 0.25).tri([k * X, y, k * Z], [k * X, y, -k * Z], [k * x, y + rise, 0]);
    else m.set('#6b5a48').tri([(k * w) / 2, y, (k * d) / 2], [(k * w) / 2, y, (-k * d) / 2], [(k * w) / 2, y + rise * 0.95, 0]);
  }
  m.set('#2d3340', 0, 0.3).box(0, y + rise - 0.1, 0, 2 * x, 0.32, 0.44, '');
}
/** A wooden inn of two or three floors, each a gallery of paper screens behind a rail. Its front looks at local +z, y 0 is the street */
function inn(ctx, s, m, f, { w = 14, d = 9, floors = 3, name = 0, seed = 1, below = 2 }) {
  const r = rng(seed * 131 + 7),
    A = ART,
    H = 2.9;
  m.at(f).set('#ffffff', 0, 0, 8);
  m.sign(A.stones, 0, -below, d / 2 + 0.5, w + 0.6, below + 0.3);
  for (const x of [-1, 1])
    m.move(x * (w / 2 + 0.3), 0, 0, (x * PI) / 2)
      .sign(A.stones, 0, -below, 0, d + 1, below + 0.3)
      .pop();
  m.set('#4a4640').box(0, 0.12, 0, w + 0.6, 0.18, d + 1, '');
  let y = 0.3;
  for (let k = 0; k < floors; k++) {
    const W = w - (k === floors - 1 && floors > 2 ? w * 0.22 : 0),
      D = d - (k ? 0.6 : 0),
      z = D / 2,
      n = max(2, round(W / 2.3)),
      bw = W / n;
    m.set('#3a281c').box(0, y, 0, W, H, D - 0.1, 'dtb');
    m.set('#ffffff', 0, 0, 8);
    for (const x of [-1, 1])
      m.move(x * (W / 2 + 0.03), 0, 0, (x * PI) / 2)
        .sign(A.plank, 0, y, 0, D, H)
        .set('#ffffff', r() < 0.45 ? 0.75 : 0, 0, 8)
        .sign(r() < 0.5 ? A.shoji[(r() * 4) | 0] : A.dark, D * 0.22, y + 0.7, 0.03, 1.7, 1.4)
        .set('#ffffff', 0, 0, 8)
        .pop();
    m.set('#4a3424')
      .box(0, y, z - 0.08, W, 0.45, 0.1, '')
      .box(0, y + 2.3, z - 0.08, W, H - 2.3, 0.1, '');
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + bw * (i + 0.5),
        door = !k && i === n >> 1,
        on = door || r() < (k ? 0.62 : 0.8);
      if (door) {
        m.set('#ffd690', 0.62).quad(
          [x - bw / 2, y, z - 0.35],
          [x + bw / 2, y, z - 0.35],
          [x + bw / 2, y + 2.3, z - 0.35],
          [x - bw / 2, y + 2.3, z - 0.35],
        );
        m.set('#ffffff', 0.7, 0, 1).sign(A.curtain, x, y + 1.35, z + 0.02, bw - 0.3, 0.95);
      } else
        m.set('#ffffff', on ? 0.6 : 0, 0, on ? 1 : 8).sign(on ? A.shoji[(r() * 4) | 0] : A.dark, x, y + 0.45, z - 0.02, bw - 0.14, 1.85);
      m.set('#24160e').box(x - bw / 2, y, z, 0.14, H, 0.14, 'd');
    }
    m.box(W / 2, y, z, 0.14, H, 0.14, 'd');
    if (k) {
      // the gallery with its rail
      m.set('#3d2a1c').box(0, y - 0.1, z + 0.5, W + 0.2, 0.12, 1.05, '');
      m.set('#6a3f26')
        .box(0, y + 0.82, z + 0.98, W + 0.2, 0.08, 0.08, '')
        .box(0, y + 0.42, z + 0.98, W + 0.2, 0.05, 0.05, '');
      for (let x = -W / 2; x <= W / 2 + 0.01; x += W / (n * 2)) m.box(x, y, z + 0.98, 0.06, 0.84, 0.06, '');
    }
    if (k < floors - 1) {
      // a skirt of tiles between two floors
      const q = y + H - 0.12;
      m.set('#ffffff', 0, 0.25, 8).quad(
        [-W / 2 - 0.8, q - 0.5, z + 1.5],
        [W / 2 + 0.8, q - 0.5, z + 1.5],
        [W / 2 + 0.4, q + 0.1, z],
        [-W / 2 - 0.4, q + 0.1, z],
        A.tiles.uv,
      );
      m.set('#1d1714').quad([W / 2 + 0.8, q - 0.62, z + 1.5], [-W / 2 - 0.8, q - 0.62, z + 1.5], [-W / 2 - 0.4, q, z], [W / 2 + 0.4, q, z]);
    } else roofOver(m, W, D, y + H, D * 0.32, 1.1, floors > 2 ? 1.6 : 0);
    y += H;
  }
  // the name over the door, a lantern at either side of it, light on the street
  m.set('#ffffff', 0.62, 0, 1).sign(A.inns[name % 4], 0, 2.95, d / 2 + 1.56, 3.6);
  for (const x of [-2, 2]) {
    m.set('#ffcf8a', 3)
      .cyl(x, 1.75, d / 2 + 1.2, 0.2, 0.2, 0.62, 9)
      .set('#20140e')
      .cyl(x, 2.36, d / 2 + 1.2, 0.13, 0.13, 0.08, 8)
      .cyl(x, 1.68, d / 2 + 1.2, 0.13, 0.13, 0.08, 8);
    halo(ctx, s, f, x, 2.05, d / 2 + 1.45, 1, WARM, 0.38);
  }
  lampAt(ctx, s, world3(f, 0, 2.6, d / 2 + 2.2), { reach: 17, power: 1.35, color: '#ffae5c' });
  ctx.glows
    .at(s)
    .at(f)
    .set(lin('#ff9c48'), 0.1, 0, 1)
    .quad([-w / 2, 0.08, d / 2 + 4.6], [w / 2, 0.08, d / 2 + 4.6], [w / 2, 0.08, d / 2], [-w / 2, 0.08, d / 2]);
}
/** A low shop with a lit front */
function shop(ctx, s, m, f, { w = 8, d = 7, name = 0, seed = 1, below = 2 }) {
  const r = rng(seed * 61 + 3),
    A = ART;
  m.at(f)
    .set('#ffffff', 0, 0, 8)
    .sign(A.stones, 0, -below, d / 2 + 0.2, w + 0.4, below + 0.2);
  m.set('#4a3626').box(0, 0, 0, w, 3, d, 'd');
  for (const x of [-1, 1])
    m.set('#ffffff', 0, 0, 8)
      .move(x * (w / 2 + 0.03), 0, 0, (x * PI) / 2)
      .sign(A.plank, 0, 0, 0, d, 3)
      .pop();
  m.set('#ffffff', 0.5, 0, 1).sign(A.window, -w * 0.12, 0.3, d / 2 + 0.05, w * 0.7, 2.1);
  m.set('#24160e').box(w * 0.36, 0.1, d / 2 + 0.04, w * 0.2, 2.2, 0.06, '');
  m.set('#ffffff', 0.62, 0, 1).sign(A.shops[name % 4], 0, 2.62, d / 2 + 1.32, min(4.4, w - 1));
  const q = 3.05;
  m.set(r() < 0.5 ? '#7a2a1c' : '#2c4a5c', 0, 0.1).quad(
    [-w / 2 - 0.2, q - 0.5, d / 2 + 1.3],
    [w / 2 + 0.2, q - 0.5, d / 2 + 1.3],
    [w / 2 + 0.2, q, d / 2],
    [-w / 2 - 0.2, q, d / 2],
  );
  // rooms over it
  const D = d - 1;
  m.set('#4a3626').box(0, 3, -0.4, w, 2.5, D, 'dt');
  m.set('#ffffff', 0, 0, 8);
  for (const x of [-1, 1])
    m.move(x * (w / 2 + 0.03), 0, -0.4, (x * PI) / 2)
      .sign(A.plank, 0, 3, 0, D, 2.5)
      .pop();
  for (let i = 0; i < 3; i++) {
    const on = r() < 0.5;
    m.set('#ffffff', on ? 0.6 : 0, 0, on ? 1 : 8).sign(
      on ? A.shoji[(r() * 4) | 0] : A.dark,
      (i - 1) * w * 0.3,
      3.6,
      D / 2 - 0.36,
      w * 0.25,
      1.4,
    );
  }
  m.move(0, 0, -0.4);
  roofOver(m, w, D, 5.5, 1.7, 0.7);
  m.pop();
  lampAt(ctx, s, world3(f, 0, 2.4, d / 2 + 1.8), { reach: 14, power: 1.1 });
  ctx.glows
    .at(s)
    .at(f)
    .set(lin('#ffb060'), 0.11, 0, 1)
    .quad([-w / 2, 0.08, d / 2 + 4], [w / 2, 0.08, d / 2 + 4], [w / 2, 0.08, d / 2], [-w / 2, 0.08, d / 2]);
}

// ---------------------------------------------------------------- lamps, rails, boards along the road
const TOWN = (s, m = 0) => s > PLACE.town[0] - m && s < PLACE.town[1] + m,
  BENDS = [1, 2, 3, 4, 5, 6].map(i => AT['h' + i]);
/** Where the sodium lamps stand: [s, side] */
const LAMPS = [];
for (const s of [
  TUN + 34,
  AT.gate + 80,
  PLACE.gate - 34,
  PLACE.gate + 38,
  PLACE.spring + 34,
  PLACE.chains,
  PLACE.view - 30,
  PLACE.view + 30,
  PLACE.coast - 14,
  PLACE.park - 40,
  PLACE.park + 46,
])
  LAMPS.push([s, s === PLACE.chains ? -1 : 1]);
for (const h of BENDS)
  for (const d of [30, 112]) {
    const out = path.curve(h + 70) > 0 ? -1 : 1;
    LAMPS.push([h + d, out]);
  }
for (let s = AT.cedars; s < PLACE.town[0] - 60; s += 172) if (abs(s - PLACE.spring) > 60) LAMPS.push([s, -1]);
LAMPS.push([AT.grass - 40, 1], [AT.grass + 150, -1], [PLACE.white + 30, -1], [PLACE.white + 210, 1], [PLACE.white + 390, -1]);
LAMPS.sort((p, q) => p[0] - q[0]);
/** White pipes where the ground falls away, snow poles up in the open, arrows in the bends */
function* rails(ctx, a, b) {
  let n = 0;
  for (const sd of [-1, 1])
    for (let s = Math.ceil(a / 4) * 4; s < b; s += 4) {
      if (s < TUN + 6 || s > L - TUN - 10 || inAir(s, 3)) continue;
      const m = ctx.chunks.at(s),
        f = lie(s, sd),
        k = pad(s, sd);
      if (f < -0.16 && k < 0.5) {
        const P = (q, y, o = 0.28) => {
          const v = path.pos(q, sd * (half(q, sd) + o), y);
          return [v.x, v.y, v.z];
        };
        m.at(M4()).set('#b9bec6', 0.02, 0.5);
        for (const y of [0.42, 0.78]) {
          const q = [P(s, y), P(s + 4, y), P(s + 4, y + 0.12), P(s, y + 0.12)];
          m.quad(...q).quad(q[1], q[0], q[3], q[2]);
          const t = [P(s, y + 0.12), P(s + 4, y + 0.12), P(s + 4, y + 0.12, 0.38), P(s, y + 0.12, 0.38)];
          sd > 0 ? m.quad(...t) : m.quad(t[1], t[0], t[3], t[2]);
        }
        m.at(path.frame(s, sd * (half(s, sd) + 0.36), 0))
          .set('#8d939c', 0, 0.3)
          .box(0, -0.5, 0, 0.11, 1.4, 0.11, 'd');
        if (s % 24 === 0) m.set(sd > 0 ? '#ffb040' : '#f4f0e0', 1.3).box(-sd * 0.12, 0.6, 0, 0.03, 0.1, 0.14, '');
      }
      if (drift(s) > 0.02 && s % 20 === 0 && !(sd === SNOWSIDE.side && s > MOUTH[0] && s < MOUTH[1])) {
        // poles for the plough, red and white, with an amber eye
        m.at(path.frame(s, sd * (half(s, sd) + 0.75), 0))
          .set('#d8dce4', 0.03)
          .cyl(0, -0.4, 0, 0.05, 0.05, 1.5, 6, false)
          .cyl(0, 1.6, 0, 0.05, 0.05, 0.5, 6, false);
        m.set('#d2331f', 0.06).cyl(0, 1.1, 0, 0.052, 0.052, 0.5, 6, false).cyl(0, 2.1, 0, 0.052, 0.052, 0.45, 6);
        m.set(sd > 0 ? '#ffb040' : '#f4f0e0', 1.7).box(-sd * 0.05, 1.3, 0, 0.05, 0.14, 0.1, '');
      }
      const c = path.curve(s);
      if (abs(c) > 1 / 125 && s % 12 === 0 && c * sd < 0 && k < 0.3) {
        // arrows on the outside of a tight bend, one side for each direction
        const up = wall(s, sd) > 0.8 ? wall(s, sd) + 0.1 : 0.95,
          h = m.at(path.faceRoad(s, sd * (half(s, sd) + 0.62), 0));
        h.set('#4a4f55').box(0, up - 1.2, -0.04, 0.07, 1.9, 0.05, 'd');
        const [u0, v0, u1, v1] = ART.arrow.uv;
        for (const [x, yaw] of [
          [-0.34, -0.75],
          [0.34, 0.75],
        ])
          h.move(x, up, 0, yaw)
            .set('#ffffff', 0.5, 0, 1)
            .quad([-0.36, 0, 0.02], [0.36, 0, 0.02], [0.36, 0.92, 0.02], [-0.36, 0.92, 0.02], sd > 0 ? [u1, v0, u0, v1] : [u0, v0, u1, v1])
            .pop();
      }
      if (++n % 50 === 0) yield;
    }
}

// ---------------------------------------------------------------- what stands where
/** The toll gate: a roof over the road on four columns, a booth at either side, its arm up. At night nobody has to pay */
function* tollGate(ctx) {
  const s = PLACE.gate,
    m = ctx.chunks.at(s),
    w = half(s, 1) + 3.2,
    f = path.frame(s, 0, 0);
  m.at(f)
    .set('#e8e2d2', 0.02, 0.15)
    .box(0, 5.5, 0, 2 * w + 1.2, 1.15, 9, 'd');
  m.set('#c22a1e', 0.35, 0.2).box(0, 5.62, 0, 2 * w + 1.26, 0.2, 9.06, 'td');
  m.set('#6f6a64').quad([-w - 0.6, 5.5, -4.5], [w + 0.6, 5.5, -4.5], [w + 0.6, 5.5, 4.5], [-w - 0.6, 5.5, 4.5]);
  for (const z of [-2.6, 2.6])
    for (const x of [-4.4, 0, 4.4])
      m.set('#fff2d4', 4.2).quad(
        [x - 1.2, 5.48, z - 0.12],
        [x + 1.2, 5.48, z - 0.12],
        [x + 1.2, 5.48, z + 0.12],
        [x - 1.2, 5.48, z + 0.12],
      );
  for (const x of [-1, 1])
    for (const z of [-3.6, 3.6]) {
      m.set('#8d8f98', 0, 0.3).cyl(x * (w - 0.1), -0.2, z, 0.2, 0.2, 5.7, 9, false);
      m.set('#e8b428', 0.04).cyl(x * (w - 0.1), 0, z, 0.23, 0.23, 1.1, 9, false);
    }
  yield;
  for (const [x, turn] of [
    [-1, 0],
    [1, PI],
  ]) {
    const g = path.frame(s, x * (half(s, x) + 1.65), 0, turn);
    m.at(g).set('#7d2a20', 0.02, 0.2).box(0, 0, 0, 1.7, 1.05, 3, 'd');
    m.set('#ffedc4', 0.95).box(0, 1.05, 0, 1.62, 1.15, 2.92, 'td');
    // whoever keeps it, and a lamp
    m.set('#2c3a5c')
      .box(0.1, 1.05, 0.2, 0.5, 0.62, 0.36, 'd')
      .set('#c58c64')
      .box(0.1, 1.67, 0.2, 0.26, 0.28, 0.26, 'd')
      .set('#1c2440')
      .box(0.1, 1.9, 0.2, 0.34, 0.1, 0.36, '');
    m.set('#4a4a55');
    for (const px of [-0.82, 0.82]) for (const pz of [-1.46, 0, 1.46]) m.box(px, 1.05, pz, 0.08, 1.15, 0.08, '');
    m.set('#e8e2d2', 0.02).box(0, 2.2, 0, 2.1, 0.22, 3.4, '');
    m.set('#ffffff', 1.1, 0, 1).sign(ART.free, 0, 2.5, 1.62, 1.9);
    // the arm stands up, out of the way
    m.set('#c8c4ba', 0, 0.2).box(0.1, 0, 2.6, 0.4, 1, 0.4, 'd');
    for (let i = 0; i < 6; i++) m.set(i % 2 ? '#c8371f' : '#f0ece0', 0.06).box(0.1, 1 + i * 0.6, 2.6, 0.12, 0.6, 0.08, '');
    lampAt(ctx, s, world3(g, x * -1, 2, 0), { reach: 13, power: 1, color: '#ffe0a8' });
  }
  yield;
  for (const [z, turn] of [
    [4.56, 0],
    [-4.56, PI],
  ]) {
    m.at(f).move(0, 0, z, turn).set('#ffffff', 1.05, 0, 1).sign(ART.gate, 0, 6.75, 0, 9.4).pop();
    m.at(f)
      .set('#4a4a55')
      .box(-3.4, 6.6, z * 0.96, 0.12, 1.5, 0.12, '')
      .box(3.4, 6.6, z * 0.96, 0.12, 1.5, 0.12, '');
  }
  for (const x of [-4.4, 4.4]) {
    halo(ctx, s, f, x, 5.2, 4.6, 2, '#ffe8c0', 0.3);
    lampAt(ctx, s, world3(f, x, 5.2, 0), { reach: 25, power: 2, color: '#ffe2ae', down: 0.8 });
  }
  yield;
}
/** Water from a rock into a trough, a small red gate and a lantern beside it */
function spring(ctx) {
  const s = PLACE.spring,
    f = path.faceRoad(s, -(half(s, -1) + 5.4), 0),
    m = ctx.chunks.at(s).at(f),
    r = rng(8);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    m.move(-2.6 + i * 0.62, 0.3 + (i % 3) * 0.7, -1.6 - (i % 2) * 0.6, r() * 6, 0, 0)
      .set(i % 2 ? '#4c4d56' : '#3d3e47', 0, 0.2)
      .geo(g, M4().makeScale(1 + r() * 0.5, 0.8 + r() * 0.5, 0.9))
      .pop();
    g.dispose();
  }
  m.set('#7a6a4c', 0, 0.2)
    .bar([0, 1.5, -1], [0, 1.32, 0.3], 0.16, 7)
    .set('#a8c8d8', 0.3, 0.8)
    .cyl(0, 0.62, 0.3, 0.05, 0.04, 0.72, 6, false);
  m.set('#5a4632').box(0, 0, 0.3, 1.8, 0.6, 0.9, 'd').set('#1e3a48', 0.02, 0.9).box(0, 0.5, 0.3, 1.6, 0.12, 0.72, '');
  torii(m.at(f).move(3.4, 0, 0.4), 2.3, 2.9);
  m.pop();
  lantern(ctx, s, m, f, -2.3, 1.4);
  lantern(ctx, s, m, f, 5.3, 1.4);
}
function torii(m, w, h) {
  m.set('#b8341e', 0.05, 0.1);
  for (const x of [-1, 1]) m.bar([x * (w / 2 + 0.12), -0.3, 0], [x * w * 0.46, h, 0], 0.24, 8);
  m.box(0, h * 0.74, 0, w * 1.12, 0.2, 0.16, '');
  for (let i = -3; i < 3; i++) {
    const y = x => h + 0.05 + 0.06 * x * x,
      a = (i / 3) * w * 0.74,
      b = ((i + 1) / 3) * w * 0.74;
    m.set('#b8341e', 0.05, 0.1)
      .bar([a, y(a), 0], [b, y(b), 0], 0.22)
      .set('#1c1a1e', 0, 0.2)
      .bar([a, y(a) + 0.18, 0], [b, y(b) + 0.18, 0], 0.26);
  }
}
function lantern(ctx, s, m, f, x, z) {
  m.at(f)
    .set('#77736a', 0, 0.03)
    .cyl(x, -0.2, z, 0.3, 0.24, 0.35, 6)
    .cyl(x, 0.15, z, 0.11, 0.11, 0.85, 6, false)
    .cyl(x, 1, z, 0.2, 0.28, 0.14, 6);
  m.set('#ffb45a', 3.4).box(x, 1.14, z, 0.28, 0.28, 0.28, 'dt').set('#6b675f').cyl(x, 1.42, z, 0.42, 0.06, 0.3, 6);
  halo(ctx, s, f, x, 1.3, z + 0.2, 0.9, '#ffa04a', 0.5);
  lampAt(ctx, s, world3(f, x, 1.35, z + 0.4), { color: '#ffa04a', reach: 8, power: 0.9 });
}
/** Stone steps up between the cedars to a row of gates, a flame to either side */
function steps(ctx) {
  const s = PLACE.steps,
    m = ctx.chunks.at(s),
    f = path.faceRoad(s, -(half(s, -1) + 2.4), 0);
  for (let i = 0; i < 26; i++) {
    const p = path.faceRoad(s, -(half(s, -1) + 4 + i * 0.75), 0),
      y = 0.2 + i * 0.36;
    m.at(p)
      .set(i % 2 ? '#6a665e' : '#5f5b54', 0, 0.04)
      .box(0, y - 1.4, 0, 2.6, 1.5, 0.95, 'd');
    if (i % 5 === 2) {
      m.move(0, y, 0);
      torii(m, 2.6, 3.1);
      m.pop();
    }
    if (i % 8 === 5) for (const x of [-1.9, 1.9]) lantern(ctx, s, m, p.clone().multiply(M4().makeTranslation(0, y, 0)), x, 0);
  }
  lantern(ctx, s, m, f, -2.4, 0);
  lantern(ctx, s, m, f, 2.4, 0);
}
/** The hot spring town: inns up the hill side, shops over the river, lanterns along the kerbs, steam from every drain */
function* town(ctx, a, b) {
  const r = rng(505),
    at = (s, sd, back) => path.faceRoad(s, sd * (half(s, sd) + back), 0),
    has = s => s >= a && s < b,
    from = PLACE.town[0] + 34,
    to = PLACE.bridge[0] - 26;
  let i = 0;
  // the side of the hill: inns with their backs to it
  for (let s = from; s < to; i++) {
    const floors = i % 3 === 1 ? 2 : 3,
      w = floors === 3 ? 15 + r() * 4 : 11 + r() * 3,
      q = s + w / 2;
    s += w + 2.4 + r() * 2;
    if (abs(q - PLACE.garage) < w / 2 + 14 || abs(q - PLACE.bath) < w / 2 + 14 || !has(q)) continue;
    inn(ctx, q, ctx.chunks.at(q), at(q, -1, 7.4), { w, d: 9, floors, name: i, seed: i + 3, below: 1 });
    if (i % 2) puff(world3(at(q, -1, 7.4), w * 0.3, 7, -3), 7, 11, 0.42);
    puff(world3(at(q + w / 2 + 1.4, -1, 1.6), 0, 0, 0), 2.4, 5.5, 0.6);
    yield;
  }
  i = 0;
  // the side of the river: shops, a few inns that go down to the water
  for (let s = from + 6; s < to; i++) {
    const big = i % 4 === 2,
      w = big ? 14 : 7.5 + r() * 2.5,
      q = s + w / 2;
    s += w + 1.6 + r() * 3;
    if (!has(q)) continue;
    const f = at(q, 1, big ? 7.2 : 6);
    if (big) inn(ctx, q, ctx.chunks.at(q), f, { w, d: 8, floors: 2, name: i + 2, seed: i + 40, below: 9 });
    else shop(ctx, q, ctx.chunks.at(q), f, { w, d: 6.6, name: i, seed: i + 11, below: 7 });
    if (i % 3 === 0) puff(world3(at(q + w / 2 + 0.8, 1, 2), 0, 0, 0), 2.6, 6, 0.55);
    yield;
  }
  // beyond the bridge the last two houses
  for (const [q, o] of [
    [PLACE.bridge[1] + 26, { w: 15, floors: 3, name: 2, seed: 71 }],
    [PLACE.bridge[1] + 46, { w: 10, floors: 2, name: 3, seed: 72 }],
  ])
    if (has(q)) {
      inn(ctx, q, ctx.chunks.at(q), at(q, -1, 7.4), { d: 9, below: 1, ...o });
      yield;
    }
  // paper lanterns on posts along both kerbs, every second one a real light
  let n = 0;
  for (let s = from; s < PLACE.town[1] - 30; s += 13, n++) {
    if (!has(s) || inAir(s, 4)) continue;
    const sd = n % 2 ? 1 : -1;
    if (sd < 0 && abs(s - PLACE.garage) < 16) continue;
    const f = at(s, sd, 0.75),
      m = ctx.chunks.at(s).at(f),
      red = n % 3 === 0;
    m.set('#2a1a14').cyl(0, -0.3, 0, 0.06, 0.05, 3, 6, false).box(0, 2.6, 0.22, 0.06, 0.06, 0.5, '');
    m.set(red ? '#ff6a3c' : '#ffd99a', red ? 2.4 : 2.8)
      .cyl(0, 1.78, 0.4, 0.17, 0.24, 0.16, 9, false)
      .cyl(0, 1.94, 0.4, 0.24, 0.24, 0.3, 9, false)
      .cyl(0, 2.24, 0.4, 0.24, 0.17, 0.16, 9, false);
    m.set('#1c120e').cyl(0, 2.38, 0.4, 0.15, 0.15, 0.08, 8).cyl(0, 1.72, 0.4, 0.15, 0.15, 0.08, 8);
    halo(ctx, s, f, 0, 2.1, 0.68, 0.95, red ? '#ff7040' : WARM, 0.42);
    if (n % 2 === 0 || red) lampAt(ctx, s, world3(f, 0, 2.1, 0.9), { color: red ? '#ff8048' : '#ffbc70', reach: 14, power: 1.25 });
  }
  yield;
  if (has(PLACE.garage)) garage(ctx);
  yield;
  if (has(PLACE.bath)) bath(ctx);
  yield;
  if (has(PLACE.bridge[0])) yield* bridge(ctx);
}
/** The garage of the town, open all night: a white hall, two doors, one of them up */
function garage(ctx) {
  const s = PLACE.garage,
    f = path.faceRoad(s, -(half(s, -1) + 9.5), 0),
    m = ctx.chunks.at(s).at(f);
  m.set('#a59f92', 0.01, 0.05).box(0, 0, 0, 17, 4.4, 9, 'd');
  m.set('#9aa0a8', 0, 0.3).quad([-8.9, 4.3, 5.2], [8.9, 4.3, 5.2], [8.9, 5.5, -5], [-8.9, 5.5, -5]);
  m.set('#ffffff', 0.62, 0, 1).sign(ART.bay, -3.9, 0.05, 4.56, 6.2, 3.3);
  m.set('#7d848c', 0, 0.3).box(4.1, 0, 4.54, 6.2, 3.3, 0.06, '');
  for (let y = 0.3; y < 3.3; y += 0.36) m.set('#5b6168').box(4.1, y, 4.58, 6.2, 0.05, 0.04, '');
  m.set('#ffffff', 0.6, 0, 1).sign(ART.garage, 0, 3.55, 4.62, 9.4, 1.9);
  for (const [i, x] of [
    [0, 7.6],
    [1, 6.5],
  ])
    m.set('#33363e').box(x, 0, 5.15, 1, 1.86, 0.7, 'd').set('#ffffff', 1.5, 0, 1).sign(ART.machine[i], x, 0.06, 5.52, 0.96, 1.74);
  // tyres in a stack, an oil drum
  for (let i = 0; i < 4; i++) m.set('#18181c', 0, 0.15).cyl(-8, i * 0.24, 5.4, 0.34, 0.34, 0.22, 10);
  m.set('#2f5a8a', 0, 0.2).cyl(-7.1, 0, 5.5, 0.3, 0.3, 0.9, 10);
  m.set('#fff2d8', 2.4).box(-3.9, 3.42, 4.9, 3, 0.1, 0.16, '').box(4.1, 3.42, 4.9, 3, 0.1, 0.16, '');
  halo(ctx, s, f, -3.9, 3.3, 5.1, 2, '#ffedc8', 0.14);
  lampAt(ctx, s, world3(f, -3.9, 3.1, 6.2), { reach: 17, power: 0.85, color: '#ffe2b8' });
  lampAt(ctx, s, world3(f, 4.6, 2.9, 6.2), { reach: 12, power: 0.5, color: '#ffe2b8' });
  ctx.glows.at(s).at(f).set(lin('#ffe2b0'), 0.14, 0, 1).quad([-7, 0.08, 10], [-0.8, 0.08, 10], [-0.8, 0.08, 4.6], [-7, 0.08, 4.6]);
}
/** The public bath: three floors, a curved gable over the door, a drum tower on the roof, a chimney, steam */
function bath(ctx) {
  const s = PLACE.bath,
    f = path.faceRoad(s, -(half(s, -1) + 8.6), 0),
    m = ctx.chunks.at(s);
  inn(ctx, s, m, f, { w: 21, d: 11, floors: 3, name: 0, seed: 99, below: 1 });
  m.at(f);
  // the gable: a bow of tiles that swings up in the middle
  const bow = x => 3.7 + 1.5 * Math.exp(-((x / 2) ** 2)) + 0.02 * x * x;
  for (let i = -8; i < 8; i++) {
    const x0 = (i / 8) * 4.6,
      x1 = ((i + 1) / 8) * 4.6;
    m.set('#3d4660', 0, 0.3).quad([x0, bow(x0), 8.4], [x1, bow(x1), 8.4], [x1, bow(x1) + 0.35, 5.6], [x0, bow(x0) + 0.35, 5.6]);
    m.set('#c89a3a', 0.12, 0.3).quad([x0, bow(x0) - 0.34, 8.42], [x1, bow(x1) - 0.34, 8.42], [x1, bow(x1), 8.42], [x0, bow(x0), 8.42]);
  }
  for (const x of [-3.7, 3.7]) m.set('#5a2a1a', 0.02).cyl(x, 0, 8, 0.2, 0.2, 3.9, 9, false);
  m.set('#ffffff', 0.9, 0, 1).sign(ART.noren, 0, 1.55, 6.5, 4.2, 1.7);
  m.set('#ffffff', 1.2, 0, 1).sign(ART.bath, 0, 3.05, 8.46, 5.6, 1.35);
  for (const x of [-3.1, 3.1]) {
    m.set('#ff7a40', 3)
      .cyl(x, 1.9, 8.3, 0.36, 0.36, 1, 10)
      .set('#1c120e')
      .cyl(x, 2.9, 8.3, 0.24, 0.24, 0.1, 9)
      .cyl(x, 1.82, 8.3, 0.24, 0.24, 0.1, 9);
    halo(ctx, s, f, x, 2.4, 8.7, 1.5, '#ff8a48', 0.42);
  }
  lampAt(ctx, s, world3(f, 0, 2.8, 9.4), { reach: 22, power: 2, color: '#ffa050' });
  // the drum tower: red screens lit from within, a white heron nobody ever saw fly
  m.set('#3a281c').box(0, 11.6, 0, 4, 1.4, 4, 'd').set('#ff5a34', 1.9).box(0, 13, 0, 3.1, 1.7, 3.1, 'td');
  m.set('#2a1710');
  for (const x of [-1.55, -0.5, 0.5, 1.55])
    for (const z of [-1.55, 1.55]) m.box(x, 13, z, 0.1, 1.7, 0.1, '').box(z, 13, x, 0.1, 1.7, 0.1, '');
  m.move(0, 0, 0);
  roofOver(m, 3.4, 3.4, 14.7, 1.3, 0.8, 1.2);
  m.pop();
  halo(ctx, s, f, 0, 13.8, 2.2, 3.4, '#ff6a40', 0.26);
  m.at(f).set('#6b4a3c', 0, 0.05).cyl(8.2, 0, -5.4, 0.95, 0.62, 21, 12).set('#c8c2b4').cyl(8.2, 19.4, -5.4, 0.72, 0.7, 0.9, 12, false);
  puff(world3(f, 8.2, 20.6, -5.4), 11, 20, 0.55, PALE);
  puff(world3(f, -6, 9.4, -2), 10, 14, 0.5);
  puff(world3(f, 4.6, 0, 8), 3.4, 7, 0.55);
  puff(world3(f, -8.4, 0, 7), 3.6, 8, 0.6);
}
/** The red bridge over the hot river, and what it stands on */
function* bridge(ctx) {
  const [a, b] = PLACE.bridge,
    N = 17,
    I = M4(),
    P = (s, lat, y) => {
      const v = path.pos(s, lat, y);
      return [v.x, v.y, v.z];
    },
    RED = '#c8341c';
  for (let i = 0; i < N; i++) {
    const s0 = a - 2 + ((b - a + 4) * i) / N,
      s1 = a - 2 + ((b - a + 4) * (i + 1)) / N,
      m = ctx.chunks.at(s0);
    for (const sd of [-1, 1]) {
      const w = half(s0, sd),
        q = (y0, x0, y1, x1, col, gloss = 0.15, emit = 0.02) => {
          m.at(I).set(col, emit, gloss);
          const c = [P(s0, sd * x0, y0), P(s1, sd * x0, y0), P(s1, sd * x1, y1), P(s0, sd * x1, y1)];
          sd > 0 ? m.quad(c[1], c[0], c[3], c[2]) : m.quad(...c);
          sd > 0 ? m.quad(...c) : m.quad(c[1], c[0], c[3], c[2]);
        };
      q(0, w, 0.22, w + 0.04, '#8a8580');
      q(0.22, w + 0.04, 0.22, w + 1, '#6f6b68');
      q(-1.3, w + 1, 0.24, w + 1, '#a02c1a', 0.2, 0.03);
      q(0.62, w + 0.62, 0.72, w + 0.62, RED, 0.25, 0.05);
      q(1.1, w + 0.56, 1.1, w + 0.74, RED, 0.25, 0.05);
      q(1.02, w + 0.56, 1.1, w + 0.56, RED, 0.25, 0.05);
      m.at(path.frame(s0, sd * (w + 0.65), 0))
        .set(RED, 0.05, 0.25)
        .box(0, 0.2, 0, 0.16, 1.1, 0.16, 'd');
      if (i % 4 === 0) {
        m.set(RED, 0.05, 0.25)
          .box(0, 0.2, 0, 0.26, 1.3, 0.26, 'd')
          .set('#d8b04a', 0.25, 0.5)
          .cyl(0, 1.5, 0, 0.1, 0.17, 0.14, 8)
          .cyl(0, 1.64, 0, 0.17, 0.02, 0.24, 8);
        m.set('#ffd08a', 3)
          .box(-sd * 0.02, 1.95, 0, 0.26, 0.4, 0.26, '')
          .set('#1c120e')
          .box(0, 2.35, 0, 0.36, 0.08, 0.36, '')
          .cyl(0, 1.8, 0, 0.03, 0.03, 0.16, 5);
        const f = path.faceRoad(s0, sd * (w + 0.65), 0);
        halo(ctx, s0, f, 0, 2.15, 0.2, 1, WARM, 0.4);
        if (i % 8 === (sd > 0 ? 0 : 4)) lampAt(ctx, s0, world3(f, 0, 2.2, 0.5), { reach: 16, power: 1.4 });
      }
    }
    // the arch under it
    const y = t => -9.6 * (2 * t - 1) ** 2 - 1.5,
      m2 = ctx.chunks.at(s0).at(I);
    for (const x of [-4.4, 4.4]) m2.set('#a02c1a', 0.03, 0.2).bar(P(s0, x, y(i / N)), P(s1, x, y((i + 1) / N)), 0.6);
    if (i % 2 === 0) for (const x of [-4.4, 4.4]) m2.bar(P(s0, x, y(i / N)), P(s0, x, -1.2), 0.22);
    if (i % 5 === 4) yield;
  }
  for (const s of [a - 3, b + 3]) {
    const m = ctx.chunks.at(s).at(path.frame(s, 0, 0));
    m.set('#6f6a64', 0, 0.05).box(0, -13, 0, 2 * half(s, 1) + 2.4, 12.9, 4, 'd');
  }
  river(ctx.chunks.at(a).at(I));
  const v = new THREE.Vector3();
  for (const [t, w, k, h] of [
    [-34, 2, 9, 15],
    [-14, -5, 8, 12],
    [12, 5, 9, 11],
    [30, -3, 11, 16],
    [58, 4, 12, 18],
    [96, -2, 14, 20],
  ])
    puff(onRiver(t, w, 0, v), k, h, 0.75, [0.5, 0.42, 0.37]);
  yield;
}
/** Where chains are put on: a hut without walls, a lamp, a board */
function chains(ctx) {
  const s = PLACE.chains,
    f = path.faceRoad(s, -(half(s, -1) + 4.4), 0),
    m = ctx.chunks.at(s).at(f);
  for (const x of [-3, 3]) for (const z of [-1.2, 1.2]) m.set('#4a3626').box(x, -0.2, z, 0.18, 2.7, 0.18, 'd');
  roofOver(m, 6.6, 2.8, 2.55, 0.9, 0.4);
  m.set('#5a4330').box(0, 0.42, -0.9, 5, 0.08, 0.5, '').set('#ffe9c0', 5).box(0, 2.42, 0, 1.4, 0.08, 0.14, '');
  m.set('#33363e').box(4.6, 0, -0.4, 1, 1.86, 0.7, 'd').set('#ffffff', 1.5, 0, 1).sign(ART.machine[0], 4.6, 0.06, -0.03, 0.96, 1.74);
  halo(ctx, s, f, 0, 2, 0.6, 2, '#ffe0b0', 0.25);
  lampAt(ctx, s, world3(f, 0, 2.2, 0.8), { reach: 13, power: 1.2 });
}
const phoneBox = (ctx, s, m, f, x, z) => {
  m.at(f).move(x, 0, z).set('#c23b2c', 0.03, 0.2).box(0, 2.1, 0, 1.06, 0.28, 1.06, '').set('#8fa39c').box(0, -0.1, 0, 1, 0.14, 1, '');
  for (const t of [0, PI / 2, PI, -PI / 2]) m.move(0, 0, 0, t).set('#ffffff', 1.25, 0, 1).sign(ART.phone, 0, 0.04, 0.5, 0.98, 2.06).pop();
  m.pop();
  halo(ctx, s, f, x, 1.4, z + 0.8, 1.7, '#d8ffe8', 0.24);
  lampAt(ctx, s, world3(f, x, 1.9, z + 1), { reach: 12, power: 1.1, color: '#d8ffe8' });
};
/** Coin telescopes and a rail in front of the dark: the city lies down there */
function lookout(ctx, s, back, w) {
  const m = ctx.chunks.at(s),
    f = path.faceRoad(s, half(s, 1) + back, 0);
  for (let x = -w; x < w; x += 4) {
    m.at(f)
      .set('#5a3a24', 0.01)
      .box(x, -0.6, 0, 0.18, 1.75, 0.18, 'd')
      .box(x + 2, 1.02, 0, 4, 0.14, 0.16, '')
      .box(x + 2, 0.55, 0, 4, 0.1, 0.1, '');
  }
  for (const x of [-7, 5]) {
    m.at(f).set('#48525c', 0, 0.35).cyl(x, -0.1, 1.2, 0.2, 0.09, 1.25, 8, false);
    m.move(x, 1.3, 1.2, 0.3, 0.1).set('#c8a43a', 0.05, 0.4).box(0, 0, 0, 0.34, 0.32, 0.72, '').pop();
  }
  m.at(f).set('#5a4330').box(0, 0.4, 2.4, 2.6, 0.1, 0.5, '').box(-1.1, 0, 2.4, 0.12, 0.42, 0.4, 'd').box(1.1, 0, 2.4, 0.12, 0.42, 0.4, 'd');
  return f;
}
/** The summit: the car park and its board, a tea house that is shut, a phone box, machines with hot cans, the weather station */
function* summit(ctx) {
  const s = PLACE.park,
    m = ctx.chunks.at(s),
    f = lookout(ctx, s, 22, 40);
  m.at(f).set('#4a3222');
  for (const x of [-14.6, -9.4]) m.box(x, -0.4, 1, 0.26, 4.1, 0.26, 'd');
  m.set('#ffffff', 0.85, 0, 1).sign(ART.top, -12, 1.6, 1.16, 5, 1.9);
  m.set('#ffe2b0', 5).box(-12, 3.75, 1.7, 1.6, 0.1, 0.16, '');
  lampAt(ctx, s, world3(f, -12, 3.4, 2.6), { reach: 14, power: 1.4 });
  yield;
  // the tea house, closed for the winter: shutters, a deep roof with snow on it
  const g = path.faceRoad(s + 24, half(s + 24, 1) + 14, 0);
  m.at(g).set('#3a281c').box(0, 0, 0, 12, 2.8, 7, 'd').set('#ffffff', 0, 0, 8).sign(ART.plank, 0, 0, 3.56, 12, 2.8);
  roofOver(m, 12, 7, 2.75, 2.3, 1);
  for (const z of [1, -1])
    m.set('#aebada', 0.03).quad(
      [z > 0 ? -6.9 : 6.9, 3, z * 4.3],
      [z > 0 ? 6.9 : -6.9, 3, z * 4.3],
      [z > 0 ? 6.9 : -6.9, 5.3, 0],
      [z > 0 ? -6.9 : 6.9, 5.3, 0],
    );
  for (const [i, x] of [
    [0, -4.6],
    [1, -3.5],
  ])
    m.set('#33363e').box(x, 0, 4, 1, 1.86, 0.7, 'd').set('#ffffff', 1.6, 0, 1).sign(ART.machine[i], x, 0.06, 4.37, 0.96, 1.74);
  halo(ctx, s, g, -4, 1.1, 4.9, 2.1, '#ffd8c0', 0.26);
  lampAt(ctx, s, world3(g, -4, 1.7, 5.4), { reach: 12, power: 1.3, color: '#ffe0cc' });
  phoneBox(ctx, s, m, g, 3.6, 5);
  yield;
  station(ctx);
  yield;
  shrine(ctx);
  yield;
}
/** The gate of the mountain's shrine over the car park: seven metres of red against the stars, a flame at either side */
function shrine(ctx) {
  const s = PLACE.park - 6,
    f = path.faceRoad(s, -(half(s, -1) + 9), 0),
    m = ctx.chunks.at(s).at(f);
  torii(m, 6.4, 7.4);
  m.at(f).set('#1c1a1e').box(-3.3, -0.4, 0, 0.5, 1.2, 0.5, '').box(3.3, -0.4, 0, 0.5, 1.2, 0.5, '');
  m.set('#d8c48a', 0.1).tube(
    [-1, -0.5, 0, 0.5, 1].map(x => [x * 2.9, 5.1 - (1 - x * x) * 0.5, 0.2]),
    0.12,
    6,
  );
  m.set('#f4f0e4', 0.2);
  for (const x of [-1.4, 0, 1.4]) m.box(x, 3.9 + x * x * 0.12, 0.24, 0.3, 0.8, 0.02, '');
  for (const x of [-4.6, 4.6]) lantern(ctx, s, m, f, x, 1.6);
  for (let i = 0; i < 9; i++)
    m.at(f)
      .set(i % 2 ? '#77788a' : '#6a6b7c', 0, 0.05)
      .box(0, i * 0.24 - 0.8, -2 - i * 0.6, 3.4, 0.95, 0.8, 'd');
  lampAt(ctx, s, world3(f, 0, 1.4, 5), { color: '#ff9a50', reach: 18, power: 2.4, down: 0 });
}
/** The weather station: a white house with one window lit, a dome, and a mast with a red lamp that burns without a break */
function station(ctx) {
  const s = PLACE.station,
    f = path.faceRoad(s, -(half(s, -1) + 13), 0),
    m = ctx.chunks.at(s).at(f);
  m.set('#a9adb8', 0.02, 0.05).box(0, 0, 0, 12, 3.6, 8, 'd').box(-3, 3.6, 0, 5.4, 2.6, 5.4, 'd');
  for (const x of [-4, -1.4, 1.2, 3.8])
    m.set(x === 1.2 ? '#ffd999' : '#1c2436', x === 1.2 ? 2.2 : 0, 0.5).quad(
      [x - 0.9, 1.1, 4.03],
      [x + 0.9, 1.1, 4.03],
      [x + 0.9, 2.4, 4.03],
      [x - 0.9, 2.4, 4.03],
    );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * (PI / 2),
      b = ((i + 1) / 5) * (PI / 2);
    m.set('#c4cbdc', 0.03, 0.3).cyl(-3, 6.2 + 2.3 * sin(a), 0, 2.3 * cos(a), max(0.01, 2.3 * cos(b)), 2.3 * (sin(b) - sin(a)), 14, false);
  }
  m.set('#ffffff', 0.7, 0, 1).sign(ART.station, 3.4, 2.6, 4.06, 3.4);
  // the mast
  const P = (x, z, y) => [6.8 + x * (1.2 - y * 0.055), y, -3 + z * (1.2 - y * 0.055)];
  m.set('#b04030', 0.03, 0.2);
  for (let y = 0; y < 18; y += 3) {
    m.set((y / 3) % 2 ? '#d8d4cc' : '#c03a26', 0.04, 0.2);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      m.bar(P(x, z, y), P(x, z, y + 3), 0.12);
    m.bar(P(-1, 1, y), P(1, 1, y + 3), 0.06)
      .bar(P(1, -1, y), P(-1, -1, y + 3), 0.06)
      .bar(P(-1, -1, y), P(-1, 1, y + 3), 0.06)
      .bar(P(1, 1, y), P(1, -1, y + 3), 0.06);
  }
  m.set('#ff3020', 5).box(6.8, 18, -3, 0.3, 0.4, 0.3, '');
  halo(ctx, s, f, 6.8, 18.2, -2.6, 2.4, '#ff3a26', 0.5);
  lampAt(ctx, s, world3(f, 1.2, 2.2, 5.2), { reach: 13, power: 1.2 });
}
/** The road down to the Shonan coast (js/skyline.js): through a cutting full of snow into its tunnel */
function* coast(ctx) {
  yield* sideRoad(ctx, {
    W: SNOWSIDE,
    path,
    half,
    mouth: k => (k < 0 ? PLACE.coast - MOUTH[0] : MOUTH[1] - PLACE.coast),
    mat: groundMaterial(),
    more: (kind, h, x, z, y) => [kind, kind ? 0 : hayAt(h), snowAt(h + 9, x, z), y],
    gravel: 0,
    ground: (x, z) => land(x, z).h,
    kerb: () => 0.15,
    bank: () => true,
    meter: d => L - TUN - 4 - (SNOWSIDE.out - d), // white up to the tunnel, like the last metres of the skyline
    upright: ART.upright,
    tall: [19, 2.1],
    tint: '#9cc4ff',
    board: ART.way.coast,
    boardAt: [31, -1],
    turn: ART.turn,
    turnAt: 1.6,
    poles: true,
    crown: ['#8995b6', '#a4afcb', '#7c88a8'],
    lamps: [
      [24, 1],
      [62, -1],
      [94, 1],
    ],
  });
}
/** Blocks across both ends, there in an event only */
function gates(mat) {
  const m = new Mason();
  blocks(m, SNOWSIDE, 10.4); // and across the mouth of the road to the coast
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

// ---------------------------------------------------------------- the sky up here
/** The valley's sky with the city on the other side, lower mountains, and its lights far down */
const swap = (t, a, b) => {
    if (!t.includes(a)) throw new Error(`Kurokami: the valley's sky no longer has "${a}"`);
    return t.replace(a, b);
  },
  HEAVENS = [
    ['vec2(-.96,-.27)', 'vec2(.35,.937)'],
    ['back=.085+.15*ridgeAt(a,3.)', 'back=.012+.085*ridgeAt(a,3.)'],
    ['front=.02+.115*ridgeAt(a*1.3,31.)', 'front=-.055+.085*ridgeAt(a*1.3,31.)'],
    [
      'c=mix(c,far,rb); c=mix(c,close,rf);',
      'c=mix(c,far,rb); { vec2 q=vec2(atan(r.x,r.z)*150.,e*420.),k=floor(q),u=fract(q)-.5; float h=h21(k+3.), low=smoothstep(.006,-.006,e)*smoothstep(-.12,-.02,e); vec3 lc=mix(vec3(1.,.62,.28),vec3(.75,.85,1.),step(.8,h21(k+9.))); c+=lc*step(.62,h)*smoothstep(.42,.05,length(u))*(.25+.75*h21(k+1.))*low*pow(max(dot(a,vec2(.35,.937)),0.),9.)*clear*.9; } c=mix(c,close,rf);',
    ],
  ];
let skyMat = null;
function buildSky() {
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
      fragmentShader: `precision highp float; varying vec3 d; ${GLSL} ${HEAVENS.reduce((t, [a, b]) => swap(t, a, b), HEAVEN)} void main(){ gl_FragColor=heaven(normalize(d)); }`,
    }),
    { userData: { kept: true } },
  );
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skyMat);
  o.frustumCulled = false;
  o.renderOrder = -99;
  return o;
}

// ---------------------------------------------------------------- putting it up
const PARTS = [
    [TUN, 1200],
    [1200, 2200],
    [2200, AT.town - 60],
    [AT.town - 60, AT.bridge - 20],
    [AT.bridge - 20, AT.h1 - 100],
    [AT.h1 - 100, AT.h4 - 100],
    [AT.h4 - 100, AT.view - 40],
    [AT.view - 40, AT.snow - 60],
    [AT.snow - 60, AT.park - 200],
    [AT.park - 200, L - TUN],
  ],
  BOARDS = [
    [TUN + 72, 1, 'onsen'],
    [PLACE.gate + 90, -1, 'lake'],
    [AT.town - 74, 1, 'town'],
    [PLACE.town[1] + 40, 1, 'top'],
    [PLACE.town[1] + 24, -1, 'town'],
    [PLACE.view - 200, 1, 'view'],
    [AT.park - 90, 1, 'city'],
    [PLACE.coast - 90, 1, 'coast1'],
    [PLACE.coast + 60, -1, 'coast2'],
  ];
let far = [];
/** May a tree or grass grow there? */
function free(x, z, h, d, s, side) {
  if (inAir(s, d < 12 ? 6 : -4) && d < 30) return false;
  const q = abs(s - PLACE.coast) < 190 ? onWay(x, z) : null;
  if (q && (q.d < SNOWSIDE.out ? q.out < 3.4 : q.d < SNOWSIDE.out + 9 && q.out < 9)) return false;
  const [w, t] = toRiver(x, z);
  if (w < 11 && t > -150 && t < 300 && h < riverY(t) + 6) return false;
  if (d < 1.5) return pad(s, side) < 0.2 && !TOWN(s, -20);
  for (const [q, k, l, deep] of PADS) if (k === side && abs(s - q) < l + 4 && d < deep + 3) return false;
  if (s < TUN + 14 && d < 13) return false;
  if (s > L - TUN - 14 && d < 13) return false;
  return !(side < 0 && abs(s - PLACE.steps) < 3.4 && d < 26);
}
const DRESS = {
  surface: SURFACE,
  puddle: PUDDLE, // the snow goes on into the shine of the road (js/road.js)
  parts: PARTS,
  next: nextPart,
  open: () => true, // it has edges of its own
  lamps: [],
  *first(ctx) {
    fresh();
    paint(ctx.atlas);
    yield;
    ctx.art = plantArt();
    yield;
    ctx.group.add(buildSky(), flakes());
    yield;
  },
  *part(ctx, a, b) {
    const add = (o, s, near = 0) => {
        o.userData.near = near;
        ctx.group.add(o);
      },
      has = s => s >= a && s < b;
    plumes.length = 0;
    yield* ground(add, a, b);
    yield* verge(add, a, b);
    yield* plant(add, a, b, 900 + a, free);
    yield* rails(ctx, a, b);
    for (const [s, sd] of LAMPS) if (has(s)) post(ctx, s, sd);
    yield;
    for (const [s, dir, id] of BOARDS) if (has(s)) sign(ctx, s, dir, ART.way[id]);
    if (has(PLACE.white - 420)) sign(ctx, PLACE.white - 420, 1, ART.warn.ice, 2.8);
    if (has(PLACE.white - 170)) sign(ctx, PLACE.white - 170, 1, ART.warn.ice, 2.8);
    if (has(AT.grass - 110)) sign(ctx, AT.grass - 110, 1, ART.warn.wind, 2.8);
    if (has(PLACE.chains - 90)) sign(ctx, PLACE.chains - 90, 1, ART.warn.chain, 2.8);
    BENDS.forEach((s, i) => has(s - 34) && sign(ctx, s - 34, 1, ART.bends[i], 2.4, 1.7));
    yield;
    if (has(PLACE.gate)) yield* tollGate(ctx);
    if (has(PLACE.spring)) spring(ctx);
    if (has(PLACE.steps)) steps(ctx);
    if (b > PLACE.town[0] && a < PLACE.town[1]) yield* town(ctx, a, b);
    if (has(PLACE.chains)) chains(ctx);
    if (has(PLACE.view)) {
      const f = lookout(ctx, PLACE.view, 7, 30);
      phoneBox(ctx, PLACE.view, ctx.chunks.at(PLACE.view), f, 16, 2);
    }
    if (has(PLACE.coast)) yield* coast(ctx);
    if (has(PLACE.park)) yield* summit(ctx);
    if (plumes.length) {
      add(steam(plumes), (a + b) / 2, 460);
      plumes.length = 0;
    }
  },
  done(w, ctx) {
    const shut = gates(ctx.mat),
      snowing = w.group.children.find(o => o.material?.uniforms?.uMuch);
    w.group.add(shut);
    w.owns.push(ctx.art);
    w.gone = () => {
      far = [];
      freshGround();
    };
    const sphere = new THREE.Vector3(),
      last = new THREE.Vector3(1e9, 0, 0),
      take = list => {
        for (const o of list) if (o.isMesh && o.frustumCulled) far.push(o);
        last.x = 1e9;
      },
      WHITE = path.y(PLACE.white);
    take(w.group.children);
    w.added = list => {
      take(list);
      // the tunnel to the coast shows the mirror of the road like the others
      for (const m of wayMaterials(SNOWSIDE)) if (!w.rms.includes(m)) w.rms.push(m);
    };
    w.live.update = (dt, t, info) => {
      shut.visible = !road.open();
      const c = info.cam.position;
      snowing.material.uniforms.uMuch.value = min(1, max(0, (c.y - WHITE + 14) / 34));
      snowing.visible = c.y > WHITE - 14;
      if (c.distanceToSquared(last) < 400) return;
      last.copy(c);
      // what lies far off is not drawn: grass goes first, then the woods, then the ground
      for (const o of far) {
        const g = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere),
          s = o.isInstancedMesh ? o.boundingSphere || g : g;
        sphere.copy(s.center);
        o.visible = sphere.distanceTo(c) - s.radius < (o.userData.near || (o.isInstancedMesh ? 700 : 1400));
      }
    };
  },
};
function fresh() {
  freshGround();
  far = [];
}
/** The steps that build it: js/worlds.js takes one a frame */
export const kurokamiSteps = () => {
  begin();
  return farSteps(PLACES[KUROKAMI], DRESS);
};
/** Its shaders on small pieces, for the start of the campaign */
export function kurokamiSample() {
  const g = sample(PLACES[KUROKAMI], DRESS),
    geo = g.children[0].geometry;
  for (const m of [...landSample(), buildSky()]) {
    const o = m.isObject3D ? m : new THREE.Mesh(geo, m);
    o.frustumCulled = false;
    g.add(o);
  }
  return g;
}
