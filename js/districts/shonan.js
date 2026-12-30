// The Shonan coast (di 11): what stands along it. The road and its two tunnels are made by js/districts/far.js from the data in
// js/shonan.js; the shore, the island, the sea, the sky and the plants by js/districts/shonan-land.js. Here: the railway with its
// halts and its train, lamps and rails along the promenade, houses, the diner, the harbour, the town, the bridge, the inns on
// the island, the lighthouse's light, the boats out at sea, and what one hears.
import { THREE, Atlas, lin, rng } from '../kit.js';
import { Mason } from '../mason.js';
import { TUN, light } from '../road.js';
import { PLACES } from '../places.js';
import { SHONAN, PLACE, HALF, SEA, HALTS, OPEN, TRACK, BESIDE, path, half, road, train, begin, nextPart } from '../shonan.js';
import { CARS, LONG } from '../coasttrain.js';
import { farSteps, sample } from './far.js';
import { SEASIDE } from '../skyline.js';
import { trainOf } from './tama-rail.js';
import { sideRoad, blocks, barriers, paintCrossing, wayMaterials } from './skyline.js';
import {
  coast,
  surf,
  surfRound,
  openSea,
  isle,
  verge,
  plant,
  wood,
  plantArt,
  buildSky,
  landSample,
  groundAt,
  stand,
  standOn,
  shoreAt,
  island,
  lighthouse,
  stars,
  swing,
  edge,
  rocks,
  quay,
  town,
  taken,
  cleared,
  besideWay,
  sink,
  landMaterial,
  C,
  LAMP,
  ISLAND,
  TURN,
  GLEAM,
} from './shonan-land.js';

const { PI, sin, cos, abs, min, max, hypot, round, floor, ceil } = Math,
  L = path.len,
  SODIUM = '#ffa24e',
  WARM = '#ffc98a',
  M4 = () => new THREE.Matrix4(),
  world3 = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
/** A quiet coast road: a lane each way, sand blown in from the beach, worn paint */
const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w-.14,w-.11,al), paint=0.; vec3 pc=vec3(.66,.64,.60); float lanes=step(al,w-.3);
      alb*=.9+.18*n1; float wear=band(al,1.3,.3)+band(al,2.9,.3); alb*=1.-.14*min(wear,1.)*lanes; float seam=band(mod(s,48.),0.,.05); alb*=1.-.35*seam*lanes; float mend=step(.9,h21(vec2(floor(s/17.),lat<0.?1.:2.)))*step(al,3.5)*step(.35,al); alb*=1.-.24*mend;
      float mid=band(lat,0.,.075)*step(fract(s/10.),.5), edge=band(al,3.86,.075); paint=max(mid,edge); paint*=.45+.55*smoothstep(.2,.55,n2+.3*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.82);
      float shore=step(372.,s)*(1.-smoothstep(1400.,1450.,s))+step(1990.,s)*(1.-smoothstep(4200.,4230.,s))+step(4640.,s)*(1.-smoothstep(5680.,5700.,s)); float sand=shore*smoothstep(-2.6,-w,lat+1.5*(vnoise(vec2(s*.16,1.))-.5)+.9*(n2-.5)); alb=mix(alb,vec3(.20,.175,.145)*(.8+.4*n2),sand*.62);
      alb=mix(alb,vec3(.12,.115,.12)*(.7+.5*n2),walk);`;

// ---------------------------------------------------------------- pictures
let ART = null;
function* paint(atlas) {
  const A = (ART = {}),
    tile = (w, h, f) => atlas.draw(w, h, f),
    say = (c, t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size)),
    mid = (c, t, x, y, size, col) => say(c, t, round(x - Atlas.measure(t, size) / 2), y, size, col),
    r = rng(1951);
  const board = (w, h, bg, rows, edge_ = '#e8e4da') =>
    tile(w, h, c => {
      c.fillStyle = edge_;
      c.fillRect(0, 0, w, h);
      c.fillStyle = bg;
      c.fillRect(2, 2, w - 4, h - 4);
      for (const [t, y, size, col = '#ffffff'] of rows) mid(c, t, w / 2, y, size, col);
    });
  const BLUE = '#1c4f9c',
    GREEN = '#0b5a3c',
    way = (jp, en, km, bg = BLUE) =>
      board(176, 88, bg, [
        [jp, 8, 32],
        [en, 42, 12],
        [km, 60, 16],
      ]);
  A.way = {
    island: way('江の島', 'Enoshima', '6 km'),
    bridge: way('江の島', 'Enoshima', '← 600 m'),
    wangan: way('湾岸線', 'Wangan line', '1 km', GREEN),
    tokyo: way('東京', 'Tokyo', '600 m', GREEN),
    beach: way('七里ヶ浜', 'Shichirigahama', '3 km'),
  };
  const skyline = (jp, en, km) =>
    board(176, 88, BLUE, [
      [jp, 8, 32],
      [en, 42, 12],
      [km, 60, 16],
    ]);
  A.mountain = skyline('黒髪山', 'Mt Kurokami', 'スカイライン');
  A.ahead = [skyline('黒髪山', 'Mt Kurokami', '→ 130 m'), skyline('黒髪山', 'Mt Kurokami', '← 130 m')];
  // the side road to the mountain: tall and lit at its corners, with an arrow; and where it ends, both ways
  A.upright = ['→', '←'].map(a =>
    tile(56, 176, c => {
      c.fillStyle = '#e8e4da';
      c.fillRect(0, 0, 56, 176);
      c.fillStyle = BLUE;
      c.fillRect(2, 2, 52, 172);
      [...'黒髪山'].forEach((k, i) => mid(c, k, 28, 8 + i * 34, 32, '#ffffff'));
      mid(c, 'Kurokami', 28, 114, 11, '#ffffff');
      mid(c, a, 28, 134, 32, '#ffd23c');
    }),
  );
  A.turn = tile(208, 72, c => {
    c.fillStyle = '#e8e4da';
    c.fillRect(0, 0, 208, 72);
    c.fillStyle = BLUE;
    c.fillRect(2, 2, 204, 68);
    say(c, '←', 10, 10, 32, '#ffffff');
    say(c, '湾岸線', 48, 8, 24, '#ffffff');
    say(c, 'Wangan line', 48, 40, 12, '#ffffff');
    c.fillStyle = '#e8e4da';
    c.fillRect(127, 8, 2, 56);
    say(c, '江の島', 134, 8, 14, '#ffffff');
    say(c, 'Enoshima', 134, 40, 11, '#ffffff');
    say(c, '→', 178, 4, 24, '#ffffff');
  });
  A.rail = yield* paintCrossing(tile, mid);
  A.view = tile(48, 64, c => {
    c.fillStyle = '#e8e4da';
    c.fillRect(0, 0, 48, 64);
    c.fillStyle = BLUE;
    c.fillRect(2, 2, 44, 60);
    mid(c, 'P', 24, 4, 32, '#ffffff');
    mid(c, '展望', 24, 42, 16, '#ffffff');
  });
  yield;
  const halt = (jp, en) =>
    tile(144, 48, c => {
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, 144, 48);
      c.fillStyle = '#1f6b52';
      c.fillRect(0, 32, 144, 5);
      mid(c, jp, 72, 3, 24, '#1c1a1e');
      mid(c, en, 72, 36, 12, '#1c1a1e');
    });
  A.halts = [halt('汐見坂', 'Shiomizaka'), halt('白浜', 'Shirahama'), halt('磯辺', 'Isobe')];
  const bay = n =>
    tile(72, 24, c => {
      c.fillStyle = '#ffedc4';
      c.fillRect(0, 0, 72, 24);
      c.fillStyle = '#e6c38a';
      c.fillRect(0, 15, 72, 9);
      c.fillStyle = '#2f5d7a';
      for (let x = 2; x < 72; x += 18) c.fillRect(x, 14, 14, 10);
      for (let i = 0; i < n; i++) {
        const x = 6 + ((r() * 4) | 0) * 18;
        c.fillStyle = ['#2c3350', '#7a3040', '#39443a'][(r() * 3) | 0];
        c.fillRect(x - 2, 13, 11, 11);
        c.fillStyle = '#d9a37c';
        c.fillRect(x + 1, 7, 6, 6);
        c.fillStyle = '#241a18';
        c.fillRect(x, 5, 8, 3);
      }
      c.fillStyle = '#5b5a50';
      for (let x = 0; x < 73; x += 18) c.fillRect(min(x, 70), 0, 2, 24);
      c.fillRect(0, 0, 72, 1);
      c.fillRect(0, 23, 72, 1);
    });
  A.train = {
    bays: [bay(0), bay(1), bay(1), bay(0)],
    dest: tile(60, 18, c => {
      c.fillStyle = '#f6f2e4';
      c.fillRect(0, 0, 60, 18);
      mid(c, '始発 磯辺', 30, 3, 12, '#1f5c46');
    }),
  };
  // shop fronts with somebody still up, and neon
  A.diner = tile(224, 56, c => {
    c.fillStyle = '#fff0cc';
    c.fillRect(0, 0, 224, 56);
    c.fillStyle = '#f2c98c';
    c.fillRect(0, 34, 224, 22);
    c.fillStyle = '#b5303a';
    for (let x = 6; x < 224; x += 36) c.fillRect(x, 31, 24, 16);
    c.fillStyle = '#e8e2d2';
    for (let x = 11; x < 224; x += 36) c.fillRect(x, 28, 14, 3);
    c.fillStyle = '#d8453a';
    for (let x = 14; x < 224; x += 36) {
      c.fillRect(x, 2, 1, 7);
      c.fillRect(x - 5, 9, 11, 4);
    }
    // the last guests, and the cook
    for (const [x, col] of [
      [52, '#24365e'],
      [66, '#5e2440'],
      [170, '#2a4a3a'],
    ]) {
      c.fillStyle = col;
      c.fillRect(x, 22, 11, 14);
      c.fillStyle = '#d9a37c';
      c.fillRect(x + 2, 14, 7, 8);
      c.fillStyle = '#1c1416';
      c.fillRect(x + 1, 12, 9, 4);
    }
    c.fillStyle = '#ffffff';
    c.fillRect(120, 18, 12, 16);
    c.fillStyle = '#d9a37c';
    c.fillRect(122, 11, 8, 7);
    c.fillStyle = '#ffffff';
    c.fillRect(121, 7, 10, 5);
    c.fillStyle = '#4a4038';
    for (let x = 0; x < 224; x += 56) c.fillRect(x, 0, 2, 56);
    c.fillRect(0, 0, 224, 2);
    c.fillRect(0, 54, 224, 2);
  });
  yield;
  A.moon = tile(224, 72, c => {
    c.fillStyle = '#140b1c';
    c.fillRect(0, 0, 224, 72);
    say(c, 'Moonlight', 14, 6, 32, '#ff7aa8');
    say(c, 'DINER', 14, 44, 24, '#5fe0ff');
    say(c, '月あかり', 118, 46, 24, '#ffd27a');
    c.fillStyle = '#ffe9a8';
    c.beginPath();
    c.arc(200, 22, 14, 0, 7);
    c.fill();
    c.fillStyle = '#140b1c';
    c.beginPath();
    c.arc(206, 18, 13, 0, 7);
    c.fill();
  });
  const neon = (rows, w, h, bg = '#120d1e') =>
    tile(w, h, c => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      for (const [t, y, size, col] of rows) mid(c, t, w / 2, y, size, col);
    });
  A.neon = {
    surf: neon(
      [
        ['波乗り', 5, 32, '#5fe8e0'],
        ['NAMI SURF', 42, 16, '#ffd27a'],
      ],
      128,
      64,
    ),
    cafe: neon(
      [
        ['喫茶', 4, 16, '#ffb35c'],
        ['夜明け', 22, 32, '#ff8f6a'],
        ['Cafe Yoake', 58, 12, '#ffe2b0'],
      ],
      112,
      76,
    ),
    hotel: tile(40, 200, c => {
      c.fillStyle = '#0c1226';
      c.fillRect(0, 0, 40, 200);
      ['ホ', 'テ', 'ル', '南', '風'].forEach((t, i) => say(c, t, 4, 8 + i * 37, 32, i > 2 ? '#ff9ac0' : '#7ac8ff'));
    }),
    hotelen: neon([['Hotel Minamikaze', 6, 24, '#7ac8ff']], 232, 38, '#0c1226'),
    bath: neon(
      [
        ['磯の湯', 5, 32, '#ff9a6a'],
        ['Iso no yu', 42, 12, '#ffd9b0'],
      ],
      112,
      60,
    ),
  };
  A.inn = ['潮騒館', '貝殻荘', '食堂いそべ', '磯料理なみき'].map((t, i) =>
    tile(32, [...t].length * 27 + 12, c => {
      const n = [...t].length;
      c.fillStyle = ['#7a1f16', '#23365e', '#f6e2ae', '#fbe6b4'][i];
      c.fillRect(0, 0, 32, n * 27 + 12);
      [...t].forEach((q, k) => say(c, q, 4, 6 + k * 27, 24, i < 2 ? '#fff0cc' : '#7a1f16'));
    }),
  );
  yield;
  A.shoji = tile(96, 48, c => {
    const g = c.createRadialGradient(40, 20, 4, 44, 22, 60);
    g.addColorStop(0, '#ffe2a6');
    g.addColorStop(0.55, '#e9a04e');
    g.addColorStop(1, '#8c4a20');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 48);
    c.fillStyle = '#4a2a16';
    for (let x = 0; x < 96; x += 8) c.fillRect(x, 0, 1, 48);
    for (let y = 7; y < 40; y += 8) c.fillRect(0, y, 96, 1);
    c.fillStyle = '#2a170d';
    for (let x = 0; x <= 96; x += 24) c.fillRect(min(x, 94) - 1, 0, 3, 48);
    c.fillRect(0, 0, 96, 2);
    c.fillRect(0, 41, 96, 7);
  });
  A.ice = board(
    112,
    56,
    '#f4f6f8',
    [
      ['氷 製氷所', 6, 24, '#1f4f9a'],
      ['Harbour ice', 36, 12, '#1f4f9a'],
    ],
    '#1f4f9a',
  );
  A.harbour = board(176, 60, '#23465e', [
    ['腰越漁港', 7, 32, '#f4eedd'],
    ['Koshigoe harbour', 41, 12, '#e2dccb'],
  ]);
  A.cape = board(176, 60, '#4b3c30', [
    ['稲村ヶ崎', 7, 32, '#f4eedd'],
    ['Inamuragasaki', 41, 12, '#e2dccb'],
  ]);
  A.lookout = board(176, 60, '#4b3c30', [
    ['江の島灯台', 7, 32, '#f4eedd'],
    ['Enoshima light', 41, 12, '#e2dccb'],
  ]);
  A.machine = [
    ['のみもの', '#b8281e', ['#c9382a', '#e8b02c', '#2a6a3a', '#7a4a2a', '#e8e4da']],
    ['コーヒー', '#1f4f9a', ['#6a3a1c', '#2a1a12', '#d8b888', '#b8281e', '#3a5a8a']],
  ].map(([top, col, drinks]) =>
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
    }),
  );
  A.boards = tile(96, 48, c => {
    // surfboards in a rack
    c.fillStyle = '#2a2230';
    c.fillRect(0, 0, 96, 48);
    ['#e8553a', '#f2d06a', '#5fc8c0', '#f4eee0', '#d86a94', '#4a7ac8'].forEach((q, i) => {
      c.fillStyle = q;
      c.beginPath();
      c.ellipse(9 + i * 16, 25, 6, 21, 0, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(20,16,30,.5)';
      c.fillRect(8 + i * 16, 5, 1, 40);
    });
  });
}

// ---------------------------------------------------------------- helpers
const gleams = []; // lamps whose light lies on the water: [x, y, z, strength, colour]
function lampAt(ctx, s, v, { color = WARM, reach = 16, power = 1, down = 0.5, gleam = 0 } = {}) {
  ctx.lights.push({ s, x: v.x, y: v.y, z: v.z, r: reach, c: lin(color).map(q => q * power * 3), down });
  if (gleam) gleams.push([v.x, v.y, v.z, gleam, lin(color)]);
}
/** A soft round glow */
function halo(ctx, s, m, x, y, z, r, color, k) {
  ctx.glows
    .at(s)
    .at(m)
    .set(lin(color), k, 0, 1)
    .quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]);
}
/** A road sign on two posts beside the road; dir: which way its readers drive */
function sign(ctx, s, dir, rect, w = 3.4, near = 1.7, lamp = true) {
  const side = -dir,
    lat = side * (half(s, side) + near + (side < 0 ? 0 : 0.4)),
    f = path.frame(s, lat, 0, dir > 0 ? 0 : PI),
    m = ctx.chunks.at(s).at(f),
    h = (w * rect.h) / rect.w;
  m.set('#5a5e66', 0, 0.2);
  for (const x of [-w * 0.32, w * 0.32]) m.cyl(x, -1, -0.07, 0.06, 0.06, 3.3 + h, 7, false);
  m.set('#30353c').quad([w / 2, 2.2, -0.03], [-w / 2, 2.2, -0.03], [-w / 2, 2.2 + h, -0.03], [w / 2, 2.2 + h, -0.03]);
  m.set('#ffffff', 0.95, 0, 1).sign(rect, 0, 2.2, 0.03, w);
  if (lamp)
    m.set('#3a3e46')
      .bar([0, 2.2 + h, 0], [0, 2.45 + h, 0.7], 0.05)
      .set('#fff0d0', 4)
      .box(0, 2.4 + h, 0.7, 0.7, 0.08, 0.16, '');
}
/** The sodium lamps of the road: an old curved arm, on the land's side; on the promenade in town small white globes */
function* lamps(ctx, a, b) {
  const dark = [
    [1430, 1965], // the cape keeps the stars
    [TURN - 20, L],
  ];
  for (let s = ceil(a / 46) * 46; s < b; s += 46) {
    if (s < 330 || dark.some(([p, q]) => s > p && s < q)) continue;
    if (s > 1300 && s < 1430 && s % 92) continue;
    if (abs(s - PLACE.mountain) < 14) continue; // the side road's own stand there
    const lat = half(s, 1) + 0.75,
      f = path.faceRoad(s, lat, 0),
      m = ctx.chunks.at(s).at(f),
      H = 7.4,
      A = 2.5;
    m.set('#3f4a4e', 0, 0.25)
      .cyl(0, 0, 0, 0.17, 0.13, 0.9, 8)
      .cyl(0, 0.9, 0, 0.085, 0.06, H - 1.4, 7, false)
      .tube(
        [
          [0, H - 0.5, 0],
          [0, H + 0.15, 0.35],
          [0, H + 0.36, 1.1],
          [0, H + 0.2, A],
        ],
        0.045,
        5,
      );
    m.set('#30383c', 0, 0.2).cyl(0, H + 0.08, A, 0.34, 0.1, 0.2, 10);
    m.set(
      lin(SODIUM).map(v => v * 0.8 + 0.2),
      6.5,
    ).cyl(0, H - 0.08, A, 0.13, 0.2, 0.17, 9);
    halo(ctx, s, f, 0, H, A, 1.7, SODIUM, 0.42);
    ctx.glows
      .at(s)
      .at(f)
      .set(lin(SODIUM), 0.075, 1)
      .cyl(0, 0.05, A, 3.8, 0.16, H - 0.1, 12, false);
    const v = world3(f, 0, H, A);
    lampAt(ctx, s, v, { color: SODIUM, reach: 27, power: 2.3, down: 0.85, gleam: s % 92 ? 0 : 0.42 });
  }
  yield;
  for (let s = ceil(a / 31) * 31; s < min(b, TURN - 12); s += 31) {
    if (town(s) < 0.3) continue;
    const e = edge(s, -1) + 3.05,
      m = ctx.chunks.at(s).at(path.faceRoad(s, -e, 0.12));
    globe(ctx, s, m, path.faceRoad(s, -e, 0.12), '#fff0d2', 0.5);
  }
  yield;
}
/** A low lamp with a round glass */
function globe(ctx, s, m, f, color, gleam) {
  m.set('#2f3a40', 0, 0.3).cyl(0, 0, 0, 0.12, 0.05, 0.5, 7).cyl(0, 0.5, 0, 0.045, 0.04, 2.6, 6, false).cyl(0, 3.08, 0, 0.12, 0.09, 0.08, 8);
  m.set(color, 4.2).cyl(0, 3.16, 0, 0.12, 0.2, 0.12, 9, false).cyl(0, 3.28, 0, 0.2, 0.2, 0.12, 9, false).cyl(0, 3.4, 0, 0.2, 0.06, 0.13, 9);
  halo(ctx, s, f, 0, 3.35, 0.05, 1.25, color, 0.4);
  lampAt(ctx, s, world3(f, 0, 3.3, 0), { color, reach: 14, power: 1.05, down: 0.25, gleam });
}
/** The handrail along the promenade: two pipes, and posts */
function* rail(ctx, a, b) {
  const I = M4(),
    skip = s => quay(s) > 0.4 || s > TURN - 8 || s < 345;
  for (let s = ceil(a / 8) * 8; s < b; s += 8) {
    if (skip(s) || skip(s + 8)) continue;
    const m = ctx.chunks.at(s).at(I),
      at = (q, y) => {
        const p = path.pos(q, -(edge(q, -1) + 3.4), y);
        return [p.x, p.y, p.z];
      };
    m.set('#dfe3e0', 0.015, 0.25);
    for (const y of [0.62, 1.06]) m.bar(at(s, y), at(s + 8, y), 0.06);
    for (const q of [s, s + 2.67, s + 5.33]) m.at(path.frame(q, -(edge(q, -1) + 3.4), 0.1)).box(0, 0, 0, 0.075, 0.98, 0.075, 'dt');
    if (s % 240 === 0) yield;
  }
  yield;
}
/** The railway in the open: bed, sleepers, rails, masts and the wire */
function* rails(ctx, a, b) {
  const from = TRACK.u(max(a, 505)),
    to = TRACK.u(min(b, TURN + 170)),
    p = {},
    q = {},
    I = M4(),
    on = (u, x, y, o = p) => {
      TRACK.at(u, o);
      return [o.x + cos(o.a) * x, y - (y < 1 ? sink(o.s) : 0), o.z + sin(o.a) * x];
    },
    seen = u => OPEN.some(([c, d]) => u >= c && u < d);
  if (b <= 505 || a >= TURN + 170) return;
  let n = 0;
  for (let u = from; u < to; u += 4) {
    if (!seen(u)) continue;
    const m = ctx.chunks.at(TRACK.at(u, q).s).at(I),
      e = min(to, u + 4);
    m.set('#a7a9ac', 0.02, 0.8);
    for (const x of [-0.53, 0.53]) {
      m.quad(on(u, x - 0.035, 0.4), on(u, x + 0.035, 0.4), on(e, x + 0.035, 0.4), on(e, x - 0.035, 0.4));
      m.quad(on(e, x - 0.04, 0.2), on(u, x - 0.04, 0.2), on(u, x - 0.035, 0.4), on(e, x - 0.035, 0.4));
    }
    m.set('#4a3b30', 0, 0.03);
    for (let k = 0; k < 4; k++) {
      const c = u + 0.3 + k;
      m.quad(on(c, -1, 0.26), on(c, 1, 0.26), on(c + 0.32, 1, 0.26), on(c + 0.32, -1, 0.26));
    }
    if (n++ % 40 === 39) yield;
  }
  for (let u = ceil(from / 42) * 42; u < to; u += 42) {
    if (!seen(u)) continue;
    TRACK.at(u, q);
    const m = ctx.chunks.at(q.s),
      halt = HALTS.some(h => abs(h - u) < 17);
    m.at(M4().makeRotationY(-q.a).setPosition(q.x, 0, q.z));
    m.set('#4d5a58', 0, 0.15).cyl(2.35, 0, 0, 0.12, 0.09, 6.6, 7, false);
    m.bar([2.35, 6, 0], [-0.25, 5.75, 0], 0.06).bar([2.35, 6.5, 0], [0.5, 5.85, 0], 0.035);
    if (halt) continue;
    m.at(I).set('#15161c');
    if (seen(u + 42) && u + 42 < TRACK.u(TURN + 170)) {
      m.bar(on(u, 0, 5.62), on(u + 21, 0, 5.55), 0.03).bar(on(u + 21, 0, 5.55), on(u + 42, 0, 5.62), 0.03);
      m.bar(on(u, 2.35, 6.45), on(u + 21, 2.35, 6), 0.03).bar(on(u + 21, 2.35, 6), on(u + 42, 2.35, 6.45), 0.03);
    }
  }
  yield;
  // where it goes into the hill
  for (const [s, face] of [
    [505, 0],
    [1452, PI],
    [1922, 0],
  ]) {
    if (s < a || s >= b) continue;
    TRACK.at(TRACK.u(s) + (face ? -0.4 : 0.4), q);
    const m = ctx.chunks.at(s).at(
      M4()
        .makeRotationY(-q.a + PI + face)
        .setPosition(q.x, 0, q.z),
    );
    m.set('#5d564e', 0, 0.03)
      .box(-4.5, -0.3, -0.5, 4.8, 8.8, 1, '')
      .box(4.5, -0.3, -0.5, 4.8, 8.8, 1, '')
      .box(0, 5.9, -0.5, 4.4, 2.6, 1, '');
    m.set('#040406').quad([-2.2, 0, -0.1], [2.2, 0, -0.1], [2.2, 5.9, -0.1], [-2.2, 5.9, -0.1]);
    m.set('#7b7266').box(0, 8.4, -0.4, 14, 0.4, 1.4, '');
    m.set([1, 0.62, 0.26], 4).box(2.6, 4.6, 0.1, 0.3, 0.3, 0.2, '');
    lampAt(ctx, s, world3(m.M, 2.6, 4.4, 1), { color: SODIUM, reach: 13, power: 1 });
  }
  yield;
}
/** A halt: one platform on the hill's side, a roof on wooden posts, a bench, its name, two lamps */
function halt(ctx, s, i) {
  const f = path.faceRoad(s, 13.55, 0),
    m = ctx.chunks.at(s).at(f), // x runs along the line, +z towards the sea
    W = 30;
  m.set('#6a655f', 0, 0.05).box(0, 0, 0, W, 1.12, 2.4, 'd');
  m.set('#a9a498', 0.01, 0.05).box(0, 1.12, 1.05, W, 0.04, 0.3, 'd').set('#e8b81c', 0.04).box(0, 1.12, 0.6, W, 0.03, 0.22, 'd');
  m.set('#8a857a').quad([-W / 2, 1.13, 0.46], [W / 2, 1.13, 0.46], [W / 2, 1.13, -1.2], [-W / 2, 1.13, -1.2]);
  for (const x of [-7, -2.4, 2.4, 7]) m.set('#5b4636').box(x, 1.12, -0.35, 0.16, 2.9, 0.16, 'd');
  // a tin roof, lit from below
  m.set('#35524c', 0, 0.2).quad([-8.4, 4, 1.1], [8.4, 4, 1.1], [8.4, 4.6, -1.4], [-8.4, 4.6, -1.4]);
  m.set('#a9825a', 0.16).quad([8.4, 3.95, 1.1], [-8.4, 3.95, 1.1], [-8.4, 4.55, -1.4], [8.4, 4.55, -1.4]);
  m.set('#26403a').box(0, 3.86, 1.1, 16.8, 0.16, 0.08, '');
  m.set('#7a5a3c', 0.05).box(0, 1.12, -1.15, 14.4, 2.2, 0.1, 'd');
  m.set('#9a6a40').box(-4.4, 1.5, -0.75, 3.2, 0.09, 0.5, '').box(4.4, 1.5, -0.75, 3.2, 0.09, 0.5, '');
  m.set('#ffffff', 0.42, 0, 1).sign(ART.halts[i], 0, 2.05, -1.08, 3.6);
  m.set('#ffffff', 1.15, 0, 1).sign(ART.machine[i % 2], 9.4, 1.13, -0.8, 1, 1.84);
  m.set('#20242c').box(9.4, 1.12, -1.15, 1.06, 1.9, 0.6, 'd');
  for (const x of [-5, 0, 5]) m.set('#fff2d0', 5).box(x, 3.98, -0.2, 1.3, 0.07, 0.14, '');
  for (const x of [-12.5, 12.5]) {
    m.set('#3f4a4e', 0, 0.2).cyl(x, 1.12, -0.9, 0.07, 0.05, 3.3, 7, false).set('#ffe2ae', 5).cyl(x, 4.4, -0.9, 0.17, 0.17, 0.2, 8);
    m.set('#3f4a4e').cyl(x, 4.6, -0.9, 0.36, 0.05, 0.14, 8);
    halo(ctx, s, f, x, 4.5, -0.8, 1.3, WARM, 0.4);
    lampAt(ctx, s + x, world3(f, x, 4.4, -0.4), { reach: 15, power: 1.15, down: 0.5 });
  }
  lampAt(ctx, s + 0.1, world3(f, 0, 3.7, 0.2), { color: '#fff0cc', reach: 17, power: 1.5, down: 0.3 });
  halo(ctx, s, f, 0, 3.1, 0.3, 5.2, WARM, 0.1);
  taken.push([s - 17, s + 17, 1]);
}

// ---------------------------------------------------------------- houses
const ROOFS = ['#2c3548', '#3b3040', '#53312c', '#2d4340', '#39424e'],
  WALLS = ['#6b655c', '#5b6166', '#74685a', '#4e4a58', '#7a7468'];
/** A house looking at the sea: a storey or two under a tiled roof, lit rooms, a balcony */
function villa(m, w, d, n, r) {
  const h = 2.9 * n + 0.4,
    y0 = -2.6,
    wall = WALLS[(r() * 5) | 0],
    o = 0.7,
    top = 1.1 + 0.5 * r();
  m.building(0, y0, 0, w, h - y0, d, { wall, style: r() < 0.5 ? 0 : 4, seed: r(), bright: 1.1 + 0.6 * r(), cw: 2.5, fh: 2.9, skip: 'tf' });
  m.set(ROOFS[(r() * 5) | 0], 0, 0.22);
  const X = w / 2 + o,
    Z = d / 2 + o,
    R = max(0.2, X - Z * 0.8),
    e = h - 0.15,
    t = h + top;
  m.quad([-X, e, Z], [X, e, Z], [R, t, 0], [-R, t, 0])
    .quad([X, e, -Z], [-X, e, -Z], [-R, t, 0], [R, t, 0])
    .tri([X, e, Z], [X, e, -Z], [R, t, 0])
    .tri([-X, e, -Z], [-X, e, Z], [-R, t, 0]);
  m.set('#2a2630').box(0, e - 0.16, 0, X * 2, 0.16, Z * 2, 't');
  if (n > 1 && r() < 0.6)
    m.set('#c9c4b8', 0.02)
      .box(0, 2.95, d / 2 + 0.6, w * 0.8, 0.1, 1.2, '')
      .box(0, 3.05, d / 2 + 1.15, w * 0.8, 0.85, 0.06, '');
}
const HOLD = []; // [from, to, how deep]: where something else stands on the land's side
function* houses(ctx, a, b) {
  const r = rng(40 + floor(a));
  let n = 0;
  for (const [lat, gap, chance] of [
    [21, 12.5, 0.62],
    [35, 13.5, 0.55],
    [50, 15, 0.5],
    [67, 17, 0.42],
    [88, 20, 0.34],
    [112, 24, 0.28],
    [140, 28, 0.22],
  ])
    for (let s = max(a, 560); s < min(b, TURN + 400); s += gap) {
      const q = s + 4 * r(),
        w = 7 + 4 * r(),
        d = 6 + 2.5 * r(),
        t = town(q),
        x = r();
      if (rocks(q) > 0.05 || x > chance * (q > 2080 || q < 1300 ? 1 : 0.3) * (q > 1990 && q < 2300 ? 0.6 : 1) + 0.12 * t) continue;
      if (HOLD.some(([p, e, deep]) => q > p - 5 && q < e + 5 && lat < deep)) continue;
      const m = ctx.chunks.at(q).at(stand(q, lat + 3 * r(), (r() - 0.5) * 0.24));
      if (t > 0.5 && r() < 0.5) {
        // in town: small blocks of flats, shops below
        const h = 8 + 3 * floor(r() * 4);
        m.building(0, -1.5, 0, w + 3, h + 1.5, d + 3, {
          wall: WALLS[(r() * 5) | 0],
          style: [0, 1, 4][(r() * 3) | 0],
          seed: r(),
          bright: 1.1 + 0.5 * r(),
          cw: 2.7,
          fh: 3,
          skip: 'f',
        });
        if (r() < 0.5) m.set('#5a5e66').cyl(2, h, 0, 0.9, 0.9, 1.6, 8);
      } else villa(m, w, d, r() < 0.7 ? 2 : 1, r);
      if (n++ % 9 === 8) yield;
    }
  yield;
}

// ---------------------------------------------------------------- places
/** The diner over the railway: a long low glass front, a neon sign on its roof, cars at the promenade */
function diner(ctx) {
  const s = PLACE.diner,
    f = stand(s, 24, 0),
    m = ctx.chunks.at(s).at(f),
    W = 24;
  m.set('#3a2430').box(0, -2, -2, W, 6.1, 9, 'd');
  m.set('#d8cfc0', 0.03, 0.2).box(0, 3.7, 2.7, W + 1.6, 0.55, 3.2, '');
  m.set('#ff5a86', 4.4)
    .box(0, 3.92, 4.32, W + 1.6, 0.09, 0.05, '')
    .set('#48d8f0', 3.6)
    .box(0, 3.76, 4.32, W + 1.6, 0.07, 0.05, '');
  m.set('#ffffff', 0.72, 0, 1);
  for (const x of [-6, 6]) m.sign(ART.diner, x, 0.55, 2.53, 11.6, 3);
  m.set('#c8c0b4', 0.03).box(0, -2, 2.56, W, 2.5, 0.1, '');
  // the sign on its frame
  m.set('#3a3440').box(-5, 4.2, -0.4, 0.14, 3.6, 0.14).box(5, 4.2, -0.4, 0.14, 3.6, 0.14);
  m.set('#1a1220').box(0, 4.75, -0.2, 13.4, 4.4, 0.24, '');
  m.set('#ffffff', 2, 0, 1).sign(ART.moon, 0, 4.85, -0.05, 13, 4.18);
  halo(ctx, s, f, 0, 6.9, 0.3, 10, '#ff6a98', 0.14);
  halo(ctx, s, f, 0, 2, 3, 13, WARM, 0.09);
  for (const x of [-8, 0, 8])
    lampAt(ctx, s - x, world3(f, x, 3.2, 6), { color: x ? WARM : '#ff86a8', reach: 24, power: 1.7, down: 0.2, gleam: x ? 0 : 0.8 });
  // a terrace with parasols shut for the night
  for (const x of [-9, -3, 3, 9]) {
    m.set('#e8e2d2', 0.02)
      .cyl(x, 0, 5, 0.04, 0.04, 2.4, 6, false)
      .set(x % 2 ? '#c8453a' : '#e8e2d2', 0.02)
      .cyl(x, 1.3, 5, 0.22, 0.05, 1.2, 8);
    m.set('#c9c4b8').cyl(x, 0.7, 5, 0.6, 0.6, 0.06, 10);
  }
}
/** The surf shop and the cafe that opens before the sun */
function shops(ctx) {
  for (const [s, rect, color, wall] of [
    [PLACE.middle - 60, ART.neon.surf, '#5fe8e0', '#2f4a52'],
    [PLACE.middle + 46, ART.neon.cafe, '#ff9a6a', '#4a2f2a'],
  ]) {
    const f = stand(s, 20.5),
      m = ctx.chunks.at(s).at(f),
      surfy = rect === ART.neon.surf;
    m.building(0, -1.6, -1.5, 11, 9.2, 8, { wall, style: 4, seed: surfy ? 0.31 : 0.62, bright: 1.2, cw: 2.7, fh: 3, skip: 'f' });
    m.set('#17131c').box(0, 0, 2.54, 10.4, 3.2, 0.08, '');
    m.set('#ffffff', 1.15, 0, 1).sign(surfy ? ART.boards : ART.diner, surfy ? -2.2 : 0, 0.4, 2.6, surfy ? 5.4 : 9.8, 2.6);
    if (surfy) m.set('#ffe2ae', 1.3).quad([1.2, 0.2, 2.6], [4.8, 0.2, 2.6], [4.8, 2.8, 2.6], [1.2, 2.8, 2.6]);
    m.set(surfy ? '#d8d2c4' : '#8c3a30', 0.03).quad([-5.4, 3, 4], [5.4, 3, 4], [5.4, 3.9, 2.6], [-5.4, 3.9, 2.6]);
    const w = 4.6,
      h = (w * rect.h) / rect.w;
    m.set('#1a1420').box(0, 4.3, 2.8, w + 0.3, h + 0.3, 0.2, '');
    m.set('#ffffff', 1.9, 0, 1).sign(rect, 0, 4.45, 2.93, w);
    halo(ctx, s, f, 0, 5.4, 3.2, 5.5, color, 0.15);
    lampAt(ctx, s, world3(f, 0, 4, 6), { color, reach: 20, power: 1.5, down: 0.1, gleam: 0.5 });
    lampAt(ctx, s + 0.2, world3(f, 0, 2, 4.4), { reach: 12, power: 1.2, down: 0.1 });
  }
}
/** Fishing boats, sheds and lamps in the harbour */
function boat(m, len, col, r) {
  const W = len * 0.15,
    a = -len / 2,
    b = len / 2,
    ring = (y0, w0, b0, y1, w1, b1) => {
      m.quad([a, y0, w0], [b0, y0, w0 * 0.55], [b1, y1, w1 * 0.55], [a, y1, w1]).quad(
        [b0, y0, -w0 * 0.55],
        [a, y0, -w0],
        [a, y1, -w1],
        [b1, y1, -w1 * 0.55],
      );
      m.quad([b0, y0, w0 * 0.55], [b0 + 0.9, (y0 + y1) / 2, 0], [b1 + 1, y1, 0], [b1, y1, w1 * 0.55]).quad(
        [b0 + 0.9, (y0 + y1) / 2, 0],
        [b0, y0, -w0 * 0.55],
        [b1, y1, -w1 * 0.55],
        [b1 + 1, y1, 0],
      );
      m.quad([a, y0, -w0], [a, y0, w0], [a, y1, w1], [a, y1, -w1]);
    };
  m.set('#7a2c24', 0, 0.1);
  ring(-0.5, W * 0.7, b - 0.6, 0.15, W * 0.9, b - 0.2);
  m.set('#e6e2d8', 0.02, 0.3);
  ring(0.15, W * 0.9, b - 0.2, 0.75, W, b + 0.2);
  m.set(col, 0.05, 0.3);
  ring(0.75, W, b + 0.2, 1.2, W * 1.04, b + 0.5);
  m.set('#8a7a62').quad([a, 0.95, W * 0.95], [b + 0.4, 1.02, W * 0.5], [b + 0.4, 1.02, -W * 0.5], [a, 0.95, -W * 0.95]);
  // the wheelhouse, its windows, the roof and what stands on it
  const x = -len * 0.12,
    l = len * 0.24,
    lit = r() < 0.4;
  m.set('#e2ded2', 0.03, 0.15).box(x, 0.95, 0, l, 1.05, W * 1.15, 'td');
  m.set(lit ? '#ffd898' : '#28344a', lit ? 1.1 : 0.05, 0.6).box(x, 2, 0, l * 0.98, 0.5, W * 1.13, 'td');
  for (const [px, pz] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
    [0, 1],
    [0, -1],
  ])
    m.set('#e2ded2').box(x + (px * l) / 2, 2, (pz * W * 1.15) / 2, 0.1, 0.5, 0.1, 'td');
  m.set(col, 0.03).box(x, 2.5, 0, l + 0.5, 0.12, W * 1.35, '');
  m.set('#8a8f96', 0, 0.2)
    .cyl(x, 2.6, 0, 0.06, 0.03, 2.6, 5, false)
    .cyl(b - 0.8, 1, 0, 0.05, 0.03, 2.4, 5, false)
    .cyl(a + 0.7, 0.95, 0, 0.05, 0.03, 2.9, 5, false);
  m.set('#2a2c34')
    .bar([x, 5.1, 0], [b - 0.8, 3.4, 0], 0.025)
    .bar([x, 5.1, 0], [a + 0.7, 3.8, 0], 0.025);
  // squid lamps in a row, dark by now; fenders
  for (let q = a + 1; q < x - l / 2; q += 0.8) m.set('#dfe8ee', 0.25).cyl(q, 3.2, 0, 0.12, 0.12, 0.24, 6);
  for (const q of [-0.3, 0, 0.3]) for (const z of [-1, 1]) m.set('#c8642c', 0.02).cyl(q * len, 0.2, z * W * 1.08, 0.13, 0.13, 0.5, 7);
}
function* harbour(ctx) {
  const [a, b] = PLACE.harbour,
    r = rng(812),
    Y = -1.2;
  // sheds along the back of the quay, below the road
  for (const [s, w, d, lit] of [
    [a + 62, 34, 9, 1],
    [a + 150, 22, 8, 0],
  ]) {
    const f = stand(s, -(HALF + 13), PI, 0, Y), // its front looks at the water
      m = ctx.chunks.at(s).at(f);
    m.set('#56707a', 0, 0.12).box(0, 0, 0, w, 3.4, d, 'd').set('#3a4c54', 0, 0.2);
    m.quad([-w / 2 - 0.5, 3.3, d / 2 + 0.8], [w / 2 + 0.5, 3.3, d / 2 + 0.8], [w / 2 + 0.5, 4.7, 0], [-w / 2 - 0.5, 4.7, 0]);
    m.quad([w / 2 + 0.5, 3.3, -d / 2 - 0.8], [-w / 2 - 0.5, 3.3, -d / 2 - 0.8], [-w / 2 - 0.5, 4.7, 0], [w / 2 + 0.5, 4.7, 0]);
    for (const x of [-1, 1]) m.set('#4b626c').tri([(x * w) / 2, 3.4, (x * d) / 2], [(x * w) / 2, 3.4, (-x * d) / 2], [(x * w) / 2, 4.6, 0]);
    // seen from the road: a lit doorway, its name
    m.move(0, 0, -d / 2 - 0.04, PI);
    for (let x = -w * 0.42; x < w * 0.02; x += 2.2)
      m.set('#ffcf8c', lit ? 0.75 : 0.2).quad([x, 1.5, 0], [x + 1.7, 1.5, 0], [x + 1.7, 2.7, 0], [x, 2.7, 0]);
    m.set('#ffffff', 1, 0, 1).sign(ART.ice, w * 0.2, 1.7, 0.02, 3.4);
    m.pop();
    lampAt(ctx, s, world3(f, 0, 3, -d / 2 - 3), { reach: 18, power: lit ? 1.5 : 0.7, down: 0.2 });
    yield;
  }
  // tall white lamps over the water, boats two deep at the quay
  for (let s = a + 20; s < b - 10; s += 58) {
    const e = edge(s, -1) + 3.6 + 33,
      f = stand(s, -e, 0, 0, Y),
      m = ctx.chunks.at(s).at(f);
    m.set('#6a7076', 0, 0.2).cyl(0, 0, 0, 0.14, 0.09, 8.4, 7, false).set('#e9f4ff', 6).box(0, 8.4, 0, 1, 0.16, 0.4, '');
    halo(ctx, s, f, 0, 8.4, 0.1, 2.6, '#d8ecff', 0.4);
    lampAt(ctx, s, world3(f, 0, 8.2, 0), { color: '#dcecff', reach: 34, power: 2, down: 0.6, gleam: 1 });
  }
  for (let s = a + 16; s < b - 16; s += 17) {
    if (r() < 0.2) continue;
    const m = ctx.chunks.at(s).at(stand(s, -(edge(s, -1) + 3.6 + 44 + 3 * r()), 0, 0, SEA + 0.1));
    boat(m, 9 + 3 * r(), ['#3a6a8c', '#d8d4c8', '#8c3a34', '#2f5a48'][(r() * 4) | 0], r);
    if (r() < 0.5) {
      m.move(0, 0, -5.2);
      boat(m, 8 + 3 * r(), ['#d8d4c8', '#3a6a8c', '#c8a040'][(r() * 3) | 0], r);
      m.pop();
    }
  }
  yield;
  // crates, nets and bollards on the quay; a rail of low posts at the road
  for (let s = a + 8; s < b - 6; s += 5.5) {
    const d = edge(s, -1) + 9 + 26 * r(),
      m = ctx.chunks.at(s).at(stand(s, -d, r() * 0.6, 0, Y));
    if (r() < 0.55) {
      const n = 1 + ((r() * 4) | 0);
      for (let i = 0; i < n; i++) m.set(['#2f6aa0', '#c8c2b0', '#c86a2c'][(r() * 3) | 0], 0.01).box(0, i * 0.42, 0, 1.2, 0.38, 0.8, 'd');
    } else if (r() < 0.4) m.set('#3c5a4a').cyl(0, 0, 0, 1.2, 0.5, 0.6, 9);
  }
  // the breakwater with its two small lights, red and green
  for (const [s, len, col] of [
    [a - 14, 104, '#ff3a2a'],
    [b + 14, 82, '#3affa0'],
  ]) {
    const m = ctx.chunks.at(s),
      d0 = edge(s, -1) + 30;
    m.at(stand(s, -(d0 + len / 2), 0, 0, SEA - 2))
      .set('#7d7a7c', 0, 0.05)
      .box(0, 0, 0, 5, 3.6, len, 'd')
      .box(-2, 3.6, 0, 0.9, 1.1, len, 'd');
    const f = stand(s, -(d0 + len - 3), 0, 0, SEA + 1.6);
    m.at(f)
      .set(col === '#ff3a2a' ? '#c8372a' : '#e8e4dc', 0.05)
      .cyl(0, 0, 0, 0.9, 0.6, 5, 10)
      .set(col, 6)
      .cyl(0, 5, 0, 0.3, 0.3, 0.5, 8);
    halo(ctx, s, f, 0, 5.3, 0.1, 2.8, col, 0.45);
    gleams.push([...world3(f, 0, 5.2, 0).toArray(), 0.7, lin(col)]);
  }
  sign(ctx, a - 30, 1, ART.harbour, 3.6);
  taken.push([a - 40, a - 24, -1]);
  yield;
}
let bars = null; // the level crossing's, while it stands
/** The side road to Mt Kurokami (js/skyline.js): over the railway, up between the houses and into a wooded knoll */
function* mountain(ctx) {
  const s = PLACE.mountain;
  taken.push([s - 16, s + 16, 1]);
  yield* sideRoad(ctx, {
    W: SEASIDE,
    path,
    half,
    mouth: 13.2,
    mat: landMaterial(),
    more: (kind, py, x, z, y) => [kind, 0, 0, kind === 2 ? 0.3 : 0],
    gravel: 0,
    ground: besideWay,
    kerb: d => (d > 8.7 && d < 12.5 ? 0.01 : 0.13), // level where the rails go
    bank: d => d > 15.1,
    meter: d => 4260 + d, // (a stretch of the coast road without sand)
    upright: ART.upright,
    tall: [18, 1.7],
    tint: '#9cc4ff',
    board: ART.mountain,
    boardAt: [27, -1],
    turn: ART.turn,
    turnAt: 3.7,
    lamps: [
      [27, 1],
      [56, -1],
      [88, 1],
    ],
  });
  bars = barriers(SEASIDE, ctx, ART.rail);
  ctx.group.add(bars.group);
  sign(ctx, s - 130, 1, ART.ahead[0]);
  sign(ctx, s + 130, -1, ART.ahead[1]);
}
/** The big hotel of the town, white, its name in blue tubes */
function hotel(ctx) {
  const s = 5215,
    f = stand(s, 36),
    m = ctx.chunks.at(s).at(f);
  m.building(0, -2, 0, 46, 36, 15, { wall: '#b9b4b0', style: 4, seed: 0.42, bright: 1.25, cw: 3.4, fh: 3.3, skip: 'f' });
  m.building(-17, 34, 0, 9, 5, 9, { wall: '#a9a4a0', style: 1, seed: 0.77, bright: 1.6, cw: 3, fh: 4 });
  m.set('#d8d2c8', 0.03).box(0, 3.4, 10.5, 20, 0.5, 6.5, '').set('#ffe2ae', 1.7).box(0, -0.2, 7.6, 18, 3.4, 0.1, 'td');
  for (const x of [-9, 9]) m.set('#c9c4b8').cyl(x, -1, 13, 0.3, 0.3, 4.4, 9, false);
  m.set('#0c1226').box(2, 34.6, 6, 24, 4.4, 0.3, '');
  m.set('#ffffff', 2, 0, 1).sign(ART.neon.hotelen, 2, 34.9, 6.2, 23.6, 3.86);
  m.set('#0c1226').box(24, 5, 6.4, 3.6, 17.4, 0.4, '');
  m.set('#ffffff', 1.9, 0, 1).sign(ART.neon.hotel, 24, 5.3, 6.65, 3.3, 16.5);
  halo(ctx, s, f, 2, 36.8, 7, 17, '#7ac8ff', 0.13);
  halo(ctx, s, f, 24, 14, 7, 10, '#ff9ac0', 0.1);
  for (const x of [-7, 7]) lampAt(ctx, s - x, world3(f, x, 3, 14), { reach: 26, power: 1.6, down: 0.4 });
  gleams.push([...world3(f, 2, 36, 7).toArray(), 1.2, lin('#7ac8ff')]);
}
/** The road to the island: a causeway off the promenade, then the long bridge with its lamps on both sides */
function* bridge(ctx) {
  const I = M4(),
    A = TURN + 5,
    [D, E] = PLACE.bridge,
    at = (s, side, x, y) => {
      const p = path.pos(s, side * (half(s, side) + x), y);
      return [p.x, p.y, p.z];
    };
  let n = 0;
  for (let s = A; s < E; s += 6) {
    const e = min(E + 1, s + 6),
      m = ctx.chunks.at(s).at(I),
      solid = s < D;
    for (const side of [-1, 1]) {
      const Q = (p, q, r, t) => (side > 0 ? m.quad(q, p, t, r) : m.quad(p, q, r, t)),
        wall = (x0, y0, x1, y1) => Q(at(s, side, x0, y0), at(e, side, x0, y0), at(e, side, x1, y1), at(s, side, x1, y1));
      m.set('#8b8892', 0, 0.08);
      wall(0.02, -0.2, 0.06, 0.52);
      m.set('#a5a2ac', 0, 0.08);
      wall(0.06, 0.52, 0.42, 0.52);
      m.set('#6d6a74', 0, 0.05);
      const foot = solid ? SEA - 1 : null,
        // the outer face, seen from above the water and from the shore
        face = (x0, y0, x1, y1) => Q(at(e, side, x0, y0), at(s, side, x0, y0), at(s, side, x1, y1), at(e, side, x1, y1));
      if (solid) {
        const b0 = at(s, side, 0.46, 0),
          b1 = at(e, side, 0.46, 0);
        Q([b1[0], foot, b1[2]], [b0[0], foot, b0[2]], at(s, side, 0.42, 0.52), at(e, side, 0.42, 0.52));
      } else {
        face(0.46, -1.7, 0.42, 0.52);
        m.set('#3c3a44');
        if (side > 0) m.quad(at(s, -1, 0.4, -1.7), at(s, 1, 0.4, -1.7), at(e, 1, 0.4, -1.7), at(e, -1, 0.4, -1.7));
      }
      m.set('#dfe3e0', 0.015, 0.25)
        .bar(at(s, side, 0.24, 0.82), at(e, side, 0.24, 0.82), 0.06)
        .bar(at(s, side, 0.24, 1.12), at(e, side, 0.24, 1.12), 0.07);
      m.bar(at(s, side, 0.24, 0.5), at(s, side, 0.24, 1.12), 0.07);
    }
    if (n++ % 16 === 15) yield;
  }
  for (let s = D + 30; s < E - 10; s += 42) {
    const m = ctx.chunks.at(s).at(path.frame(s, 0, 0)),
      y = path.y(s);
    m.set('#5f5c66', 0, 0.05)
      .box(0, SEA - y - 3, 0, 5.4, y - SEA + 1.2, 1.7, 'td')
      .box(0, -2.7, 0, 9.4, 1.1, 2.1, '');
  }
  yield;
  let i = 0;
  for (let s = TURN + 14; s < E - 6; s += 23, i++) {
    const side = i % 2 ? 1 : -1,
      f = path.faceRoad(s, side * (half(s, side) + 0.24), 0.5);
    globe(ctx, s, ctx.chunks.at(s).at(f), f, '#ffdca0', s > TURN + 80 ? 0.75 : 0);
  }
  yield;
}
/** The gate of the island and the inns below its hill */
function* gate(ctx) {
  const s = PLACE.torii - 34,
    f = path.frame(s, 0, 0),
    m = ctx.chunks.at(s).at(f),
    X = HALF + 1.7,
    H = 8.4,
    GREEN = '#3f6a5e';
  for (const x of [-X, X]) {
    m.set('#6f6a66').cyl(x, -1, 0, 0.95, 0.85, 1.5, 12);
    m.set(GREEN, 0.02, 0.35).cyl(x, 0.5, 0, 0.42, 0.36, H - 0.5, 12, false);
  }
  m.box(0, H - 2.1, 0, X * 2 + 1.6, 0.5, 0.42, '');
  // the lintel turns up at its ends
  for (const [x0, y0, x1, y1] of [
    [-X - 2, 0.55, -X * 0.4, 0],
    [-X * 0.4, 0, X * 0.4, 0],
    [X * 0.4, 0, X + 2, 0.55],
  ]) {
    m.quad([x0, H + y0, 0.4], [x1, H + y1, 0.4], [x1, H + y1 + 0.75, 0.55], [x0, H + y0 + 0.75, 0.55]);
    m.quad([x1, H + y1, -0.4], [x0, H + y0, -0.4], [x0, H + y0 + 0.75, -0.55], [x1, H + y1 + 0.75, -0.55]);
    m.quad([x0, H + y0 + 0.75, 0.55], [x1, H + y1 + 0.75, 0.55], [x1, H + y1 + 0.75, -0.55], [x0, H + y0 + 0.75, -0.55]);
    m.quad([x0, H + y0, -0.4], [x1, H + y1, -0.4], [x1, H + y1, 0.4], [x0, H + y0, 0.4]);
  }
  m.box(0, H - 1.6, 0, 0.7, 1.6, 0.3, '');
  for (const x of [-X, X]) {
    for (const z of [3, -3]) lampAt(ctx, s, world3(f, x * 0.8, 1.2, z), { reach: 17, power: 1.5, down: 0 });
    m.set('#2a2c30')
      .box(x * 1.02, 0, 1.6, 0.4, 0.3, 0.3)
      .set('#fff0c8', 5)
      .box(x * 1.02, 0.3, 1.6, 0.3, 0.06, 0.2, '');
  }
  yield;
  // stone lanterns on the way up to it
  for (const q of [6428, 6442, 6456]) {
    const g = path.faceRoad(q, -(half(q, -1) + 1), 0),
      k = ctx.chunks.at(q).at(g);
    k.set('#7d7a74', 0, 0.05).box(0, 0, 0, 0.7, 0.3, 0.7).cyl(0, 0.3, 0, 0.17, 0.15, 1, 8, false).box(0, 1.3, 0, 0.62, 0.14, 0.62, '');
    k.set('#ffb765', 3).box(0, 1.44, 0, 0.38, 0.4, 0.38, 'td').set('#7d7a74', 0, 0.05).cyl(0, 1.84, 0, 0.55, 0.1, 0.34, 6);
    halo(ctx, q, g, 0, 1.65, 0.3, 1.1, WARM, 0.35);
    lampAt(ctx, q, world3(g, 0, 1.8, 0.8), { color: '#ffb765', reach: 13, power: 1.25, down: 0 });
  }
  // the inns: two storeys of wood, paper windows, a board of names, lanterns
  const r = rng(31);
  for (const [q, side, i, w] of [
    [6498, 1, 0, 13],
    [6518, 1, 2, 11],
    [6538, 1, 1, 12],
    [6560, 1, 3, 12],
    [6543, -1, 2, 12],
    [6562, -1, 0, 11],
  ]) {
    const lat = side * (half(q, side) + 5.6),
      g = path.faceRoad(q, lat, 0),
      k = ctx.chunks.at(q).at(g);
    g.elements[13] = path.y(q);
    k.at(g);
    k.set('#33231a').box(0, -4, -1.4, w, 10.4, 7, 'd');
    for (const y of [0.35, 3.6])
      for (let x = -w / 2 + 1.7; x < w / 2 - 0.8; x += 3)
        k.set('#ffffff', y > 1 ? (r() < 0.6 ? 0.95 : 0.12) : 1.15, 0, 1).sign(ART.shoji, x, y, 2.13, 2.7, 2.05);
    k.set('#232c3c', 0, 0.25).quad([-w / 2 - 0.7, 2.8, 3.5], [w / 2 + 0.7, 2.8, 3.5], [w / 2 + 0.7, 3.5, 2.1], [-w / 2 - 0.7, 3.5, 2.1]);
    k.quad([-w / 2 - 0.8, 6.2, 3], [w / 2 + 0.8, 6.2, 3], [w / 2 + 0.8, 8.6, -1.4], [-w / 2 - 0.8, 8.6, -1.4]);
    k.quad([w / 2 + 0.8, 6.2, -5.8], [-w / 2 - 0.8, 6.2, -5.8], [-w / 2 - 0.8, 8.6, -1.4], [w / 2 + 0.8, 8.6, -1.4]);
    // the ends of the house: boards, beams, a window upstairs and one on the stairs
    for (const x of [-1, 1]) {
      k.move((x * w) / 2 + x * 0.02, 0, -1.4, (x * PI) / 2);
      for (let z = -3.1, i = 0; z < 3.3; z += 0.52, i++)
        k.set(i % 2 ? '#4a3424' : '#3f2c1f', 0, 0.04).quad([z, -3, 0.01], [z + 0.46, -3, 0.01], [z + 0.46, 6.3, 0.01], [z, 6.3, 0.01]);
      k.set('#241710').box(0, 2.9, 0.03, 7, 0.24, 0.08, '').box(0, 6, 0.03, 7, 0.24, 0.08, '');
      k.set('#ffffff', r() < 0.7 ? 0.9 : 0.15, 0, 1).sign(ART.shoji, -1.2, 3.8, 0.05, 2.4, 1.6);
      k.set('#ffc98a', 1.1).quad([1.4, 0.9, 0.05], [2.3, 0.9, 0.05], [2.3, 2.1, 0.05], [1.4, 2.1, 0.05]);
      k.set('#241710').box(1.85, 0.9, 0.06, 0.06, 1.2, 0.04, '').box(1.85, 1.47, 0.06, 0.9, 0.06, 0.04, '');
      k.pop();
    }
    for (const x of [-1, 1])
      k.set('#2a1d16').tri([(x * w) / 2, 6.3, x * 3.5 - 1.4], [(x * w) / 2, 6.3, -x * 3.5 - 1.4], [(x * w) / 2, 8.3, -1.4]);
    const sg = ART.inn[i];
    k.set('#1c1210').box(w / 2 - 0.7, 3.1, 2.75, 0.18, (0.9 * sg.h) / sg.w + 0.2, 1, '');
    k.move(w / 2 - 0.7, 3.2, 2.75, PI / 2)
      .set('#ffffff', 1.2, 0, 1)
      .sign(sg, 0, 0, 0.1, 0.9)
      .pop();
    k.move(w / 2 - 0.7, 3.2, 2.75, -PI / 2)
      .set('#ffffff', 1.2, 0, 1)
      .sign(sg, 0, 0, 0.1, 0.9)
      .pop();
    for (let x = -w / 2 + 1; x < w / 2; x += 2.6)
      k.set('#ff7a3a', 2.4).cyl(x, 2.05, 3.3, 0.16, 0.22, 0.16, 8, false).cyl(x, 2.21, 3.3, 0.22, 0.16, 0.22, 8, false);
    halo(ctx, q, g, 0, 2.3, 3.5, 6, WARM, 0.1);
    lampAt(ctx, q, world3(g, 0, 2.4, 4), { color: '#ffb070', reach: 15, power: 1.7, down: 0.1 });
    yield;
  }
}
/** The lookout under the lighthouse, and small lamps along the road round the island */
function* roundIsland(ctx) {
  for (let s = 6590; s < L - TUN - 12; s += 37) {
    const f = path.faceRoad(s, half(s, 1) + 0.55, 0),
      m = ctx.chunks.at(s).at(f);
    m.set('#4a3d33').box(0, 0, -0.1, 0.16, 4.1, 0.16, 'd').box(0, 3.9, 0.35, 0.1, 0.1, 1, '');
    m.set('#ffd49a', 5).cyl(0, 3.55, 0.7, 0.14, 0.14, 0.26, 8).set('#2c2f34').cyl(0, 3.8, 0.7, 0.3, 0.06, 0.12, 8);
    halo(ctx, s, f, 0, 3.6, 0.75, 1.3, WARM, 0.42);
    lampAt(ctx, s, world3(f, 0, 3.5, 0.9), { reach: 17, power: 1.35, down: 0.5 });
  }
  const s = PLACE.light,
    e = half(s, -1);
  bench(ctx, s - 9, -(e + 1.5), path.y(s) + 0.1);
  bench(ctx, s + 9, -(e + 1.5), path.y(s) + 0.1);
  machines(ctx, s + 30, 1, path.y(s + 30));
  sign(ctx, s - 34, 1, ART.lookout, 3.2, 0.9);
  // a round lamp over the wall, and two old coin telescopes
  for (const d of [-3, 3]) {
    const m = ctx.chunks.at(s).at(path.frame(s + d, -(e + 1), 0.55, PI / 2));
    m.set('#c8c2b4', 0.02).cyl(0, 0, 0, 0.2, 0.09, 0.9, 8, false).set('#3a6a8c', 0.03, 0.3).box(0, 0.9, 0, 0.3, 0.32, 0.6, '');
  }
  yield;
}
function bench(ctx, s, lat, y) {
  const f = path.faceRoad(s, lat, 0);
  f.elements[13] = y;
  ctx.chunks
    .at(s)
    .at(f)
    .set('#8a6040', 0.01)
    .box(0, 0.42, 0, 1.9, 0.08, 0.5, '')
    .set('#5a5e60')
    .box(-0.7, 0, 0, 0.1, 0.42, 0.44, 'd')
    .box(0.7, 0, 0, 0.1, 0.42, 0.44, 'd');
}
/** Two drinks machines under a small roof */
function machines(ctx, s, side, y) {
  const f = path.faceRoad(s, side * (half(s, side) + 1.25), 0),
    m = ctx.chunks.at(s);
  f.elements[13] = y;
  m.at(f);
  m.set('#6a665f').box(0, -0.6, 0, 2.7, 0.72, 1.1, 'd');
  ART.machine.forEach((q, i) => {
    const x = i ? 0.6 : -0.6;
    m.set('#20242c').box(x, 0.12, -0.06, 1.08, 1.96, 0.7, 'd');
    m.set('#ffffff', 1.2, 0, 1).sign(q, x, 0.14, 0.3, 1.04, 1.9);
  });
  halo(ctx, s, f, 0, 1.2, 0.6, 2.6, '#dff0ff', 0.16);
  lampAt(ctx, s, world3(f, 0, 1.3, 1.5), { color: '#e6f2ff', reach: 11, power: 1.5, down: 0 });
}
/** Boats far out with their lamps on: squid fishers, and one that comes home */
const BOATS = [
  [1500, -900],
  [2350, -1350],
  [2900, -800],
  [3300, -1700],
  [3900, -1150],
  [4700, -1500],
].map(([q, lat]) => {
  const p = shoreAt(q);
  return [p.x + cos(p.a) * lat, p.z + sin(p.a) * lat, q];
});

// ---------------------------------------------------------------- what moves, and what one hears
/** Blocks across both ends, there in an event only */
function gates(mat) {
  const m = new Mason();
  blocks(m, SEASIDE, 7.7); // and across the mouth of the side road, before the railway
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
/** The two long beams of the lighthouse, turning slowly; they never point at anybody harder than at anybody else */
function beams() {
  const g = new Mason();
  for (const way of [0, PI]) {
    g.at(M4().makeRotationY(way));
    g.move(0, 0, 0, 0, PI / 2);
    g.set([1, 0.93, 0.74], 0.055, 1).cyl(0, -420, 0, 21, 0.7, 420, 16, false);
    g.set([1, 0.93, 0.74], 0.05, 1).cyl(0, -160, 0, 6, 0.5, 160, 12, false);
    g.pop();
  }
  return g;
}
function moving(w, ctx) {
  const group = new THREE.Group(),
    { m, g } = trainOf(ART.train, '#1f6b50', '#e4d8b0'),
    body = m.mesh(ctx.mat),
    glow = g.mesh(ctx.glow),
    cars = new THREE.Group(),
    lamp = new THREE.Group(),
    ray = beams().mesh(ctx.glow),
    top = island(C[0], C[1]) + LAMP,
    p = {},
    TURNS = 26; // seconds for the lamp to go round: each of its two beams passes every thirteen
  glow.renderOrder = ray.renderOrder = 10;
  glow.position.y = 0;
  cars.add(body, glow);
  cars.visible = false;
  lamp.add(ray);
  lamp.position.set(C[0], top, C[1]);
  group.add(cars, lamp);
  group.userData.always = true;
  let wheel = 0,
    wave = 2,
    gull = 14,
    was = 0;
  return {
    group,
    update(dt, t, info) {
      const c = info.cam.position,
        a = (t / TURNS) * 2 * PI,
        P = road.sound;
      lamp.rotation.y = -a;
      // the light swells a little when a beam comes past, and never goes out
      const dx = c.x - C[0],
        dz = c.z - C[1],
        d = hypot(dx, dz) || 1,
        face = abs((dx * -sin(-a) + dz * -cos(-a)) / d);
      swing(0.72 + 0.5 * face ** 14);
      GLEAM.uBeam.value.set(C[0], C[1], -sin(-a), -cos(-a));
      ray.visible = d > 30;
      cars.visible = train.on && OPEN.some(([q, e]) => train.u > q - 20 && train.u < e + 20);
      if (cars.visible) {
        TRACK.at(train.u, p);
        const half_ = (CARS * LONG) / 2;
        cars.position.set(p.x + sin(p.a) * half_ * train.way, 0.38 - sink(p.s), p.z - cos(p.a) * half_ * train.way);
        cars.rotation.y = -p.a + (train.way < 0 ? PI : 0);
      }
      if (!P?.wild || dt <= 0) return;
      const heard = (x, y, z, reach) => {
        const q = hypot(x - c.x, y - c.y, z - c.z);
        return max(0, 1 - q / reach) ** 1.6;
      };
      if (cars.visible) {
        const step = abs(train.u - was) < 20 ? abs(train.u - was) : 0,
          v = heard(p.x, 1, p.z, 130);
        wheel += step;
        if (wheel > 12.5) {
          wheel = 0;
          if (v > 0.02) P.wild('wheels', v * 0.8, max(-0.8, min(0.8, (p.x - c.x) / 60)), 0.4);
        }
      }
      was = train.u;
      if ((wave -= dt) < 0) {
        wave = 4.2 + 2.4 * abs(sin(t * 0.7));
        const low = max(0, 1 - max(0, c.y - 8) / 40);
        P.wild('surf', (info.inTunnel ? 0.05 : 0.75) * low, -0.25, abs(sin(t * 1.3)));
      }
      if ((gull -= dt) < 0) {
        gull = 19 + 14 * abs(sin(t * 0.31));
        if (!info.inTunnel) P.wild('gull', 0.5, sin(t), abs(sin(t * 2.1)));
      }
    },
  };
}

// ---------------------------------------------------------------- putting it up
const PARTS = [
  [TUN, 1200],
  [1200, 2080],
  [2080, 3000],
  [3000, 3960],
  [3960, 4800],
  [4800, TURN],
  [TURN, PLACE.bridge[1]],
  [PLACE.bridge[1], L - TUN],
];
let far = [];
const DRESS = {
  surface: SURFACE,
  parts: PARTS,
  next: nextPart,
  open: () => true, // it has edges of its own
  lamps: [],
  *first(ctx) {
    gleams.length = taken.length = HOLD.length = 0;
    far = [];
    yield* paint(ctx.atlas);
    yield;
    ctx.art = plantArt();
    yield;
    HOLD.push(
      [PLACE.diner - 16, PLACE.diner + 16, 34],
      [PLACE.middle - 68, PLACE.middle - 52, 28],
      [PLACE.middle + 38, PLACE.middle + 54, 28],
      [5180, 5250, 60],
      [PLACE.mountain - 11, PLACE.mountain + 11, 60],
      [PLACE.mountain - 34, PLACE.mountain + 34, 170],
    );
    ctx.group.add(buildSky(), openSea(), surfRound());
    yield;
    // the island and its lighthouse are there from the first beach on
    const add = (o, s) => ctx.group.add(o);
    yield* isle(add);
    ctx.group.add(lighthouse());
    const top = island(C[0], C[1]) + LAMP,
      list = [[C[0], top, C[1], 15, [1, 0.9, 0.66], 1.5, 1]];
    for (const [x, z] of BOATS) list.push([x, SEA + 5, z, 7, [0.82, 1, 0.93], 1.3]);
    // the inns' lights at the foot of the hill, from far away
    for (let i = 0; i < 15; i++) {
      const p = path.pos(6470 + i * 9, (i % 2 ? 1 : -1) * 7, 3 + (i % 3));
      list.push([p.x, p.y, p.z, 1.1, [1, 0.66, 0.32], 0.55, 0, 1]);
    }
    for (let s = PLACE.bridge[0]; s < PLACE.bridge[1]; s += 46) {
      const p = path.pos(s, -4.7, 3.8);
      list.push([p.x, p.y, p.z, 0.9, [1, 0.8, 0.5], 0.4, 0, 1]);
    }
    ctx.group.add(stars(list));
    yield;
  },
  *part(ctx, a, b) {
    const add = (o, s, near = 0) => {
        o.userData.near = near;
        ctx.group.add(o);
      },
      has = s => s >= a && s < b,
      head = a <= TUN,
      end = b === TURN;
    if (a < TURN) {
      const from = head ? -500 : a,
        to = end ? TURN + 900 : b;
      yield* coast(add, from, to, -1);
      yield* coast(add, from, to, 1);
      yield* surf(add, from, to);
      for (const [i, s] of [PLACE.halt, PLACE.middle, PLACE.stop].entries()) if (has(s)) halt(ctx, s, i);
      if (has(PLACE.mountain)) yield* mountain(ctx);
      yield* rails(ctx, a, end ? TURN + 170 : b);
      yield* rail(ctx, a, b);
      yield* lamps(ctx, a, b);
      yield* houses(ctx, a, end ? TURN + 400 : b);
      if (has(PLACE.diner)) (diner(ctx), machines(ctx, PLACE.diner - 34, -1, 0.12));
      if (has(PLACE.middle)) shops(ctx);
      if (has(PLACE.harbour[0])) yield* harbour(ctx);
      if (has(5215)) hotel(ctx);
      if (has(460)) sign(ctx, 460, 1, ART.way.island);
      if (has(620)) sign(ctx, 620, -1, ART.way.wangan);
      if (has(PLACE.cape)) {
        sign(ctx, PLACE.cape - 40, 1, ART.cape, 3.2, 1);
        sign(ctx, PLACE.cape + 34, 1, ART.view, 1.1, 1, false);
        for (const d of [-8, 8]) bench(ctx, PLACE.cape + d, -(edge(PLACE.cape, -1) + 2), path.y(PLACE.cape) + 0.13);
      }
      if (has(1245)) (machines(ctx, 1262, -1, 0.12), sign(ctx, 1214, 1, ART.way.beach));
      if (has(3080)) for (const d of [-7, 7]) bench(ctx, 3080 + d, -(edge(3080, -1) + 2), 0.13);
      if (has(5460)) sign(ctx, 5460, 1, ART.way.bridge);
      yield;
      yield* plant(add, a, end ? TURN + 420 : b, 900 + a);
    } else if (a < PLACE.bridge[1]) yield* bridge(ctx);
    else {
      yield* verge(add);
      yield* gate(ctx);
      yield* roundIsland(ctx);
      sign(ctx, L - TUN - 130, 1, ART.way.tokyo, 3.2, 1);
      yield* wood(add);
    }
  },
  done(w, ctx) {
    const shut = gates(ctx.mat),
      live = moving(w, ctx);
    w.group.add(shut, live.group);
    w.owns.push(ctx.art);
    w.gone = () => {
      gleams.length = 0;
      far = [];
      bars = null;
    };
    const sphere = new THREE.Vector3(),
      last = new THREE.Vector3(1e9, 0, 0),
      best = [],
      sea = w.group.children.find(o => o.position.y < SEA && o.isMesh);
    const take = list => {
      for (const o of list) if (o.isMesh && o.frustumCulled && !o.userData.always) far.push(o);
      last.x = 1e9;
    };
    take(w.group.children);
    w.added = list => {
      take(list);
      // the side road's tunnel shows the mirror of the road like the others
      for (const m of wayMaterials(SEASIDE)) if (!w.rms.includes(m)) w.rms.push(m);
    };
    w.live.update = (dt, t, info) => {
      shut.visible = !road.open();
      live.update(dt, t, info);
      bars?.update(dt, info, road.sound);
      const c = info.cam.position;
      sea.position.set(c.x, SEA - 0.22, c.z);
      if (c.distanceToSquared(last) < 400) return;
      last.copy(c);
      // what lies far off is not drawn: grass first, then houses and lamps, then the hills
      for (const o of far) {
        const g = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere),
          s = o.isInstancedMesh ? o.boundingSphere || g : g;
        sphere.copy(s.center);
        o.visible = sphere.distanceTo(c) - s.radius < (o.userData.near || 1900);
      }
      best.length = 0;
      for (const q of gleams) best.push([hypot(q[0] - c.x, q[2] - c.z) / q[3], q]);
      best.sort((p, q) => p[0] - q[0]);
      // the lighthouse has one of the ten for itself
      GLEAM.uGleam.value[0].set(C[0], island(C[0], C[1]) + LAMP, C[1], 1);
      GLEAM.uGleamCol.value[0].set(1.5, 1.3, 0.9);
      for (let i = 1; i < 10; i++) {
        const q = best[i - 1]?.[1],
          v = GLEAM.uGleam.value[i];
        q ? v.set(q[0], q[1], q[2], q[3]) : v.set(0, -999, 0, 0);
        if (q) GLEAM.uGleamCol.value[i].set(...q[4]).multiplyScalar(1.8);
      }
    };
  },
};
/** The steps that build it: js/worlds.js takes one a frame */
export const shonanSteps = () => {
  begin();
  return farSteps(PLACES[SHONAN], DRESS);
};
/** Its shaders on small pieces, for the start of the campaign */
export function shonanSample() {
  const g = sample(PLACES[SHONAN], DRESS),
    geo = g.children[0].geometry;
  for (const m of landSample()) {
    const o = m.isObject3D ? m : new THREE.Mesh(geo, m);
    o.frustumCulled = false;
    g.add(o);
  }
  return g;
}
