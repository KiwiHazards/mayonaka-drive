// The third car meet: Daikoku parking area, under the ramps of the Wangan. The place as data for js/meet.js: a ring of cars
// in the aisle before the rest house, and the rows round it full of cars that are different every night. The ring is real
// cars (yours and up to seven more); the rows are one cheap mesh (`lowCar` of js/crowd.js), made again at each visit.
// The car park itself is the district's (js/districts/daikoku.js): here only what a meet adds to it.
import { THREE, Mesher, rng } from './kit.js';
import { lowCar } from './crowd.js';
import * as history from './history.js';
import { PART_IDS } from './career.js';
import { SPOT, BAY, DEEP, ROWS as SPAN, bayAt, road } from './daikoku.js';

/** Where the ring stands: the middle of the aisle before the rest house, on the road `daikoku` */
export const AT = Math.round((SPOT.aisle[1][0] + SPOT.aisle[1][1]) / 2) - 4;
const SHOP_DI = 8, // the pier (DAIKOKU in js/daikoku.js)
  ROWS = 32, // cars in the rows on a full night
  PAINTS = [
    '#c8c2d0',
    '#20232e',
    '#7a1c2a',
    '#28486a',
    '#b89a4a',
    '#e6e2dc',
    '#30463c',
    '#a8452c',
    '#3c3f58',
    '#d4d0c4',
    '#5a2a5e',
    '#1c6a78',
  ];

// people who come to look and be looked at: no races, only talk
const REGULARS = [
  {
    name: 'Goro Shiina',
    jp: '椎名五郎',
    crew: 'Long haul, on his break',
    car: 'royale',
    look: { paint: 1, wheels: 0, wing: 0, glow: 0 },
    lines: [
      'Forty tonnes are asleep over there. This one is for me.',
      'Sendai by six. I have time for one bowl of noodles.',
      'You came down the loop too fast. Everybody does, once.',
    ],
  },
  {
    name: 'Mina Kurata',
    jp: '倉田美奈',
    crew: 'Works the noodle counter',
    car: 'momo',
    look: { paint: 4, wheels: 1, wing: 0, glow: 0 },
    lines: [
      'Soba is 380 yen. Advice about your camber is free.',
      'I close at three. Nobody has ever noticed.',
      'The loud ones eat the most. I am not complaining.',
    ],
  },
  {
    name: 'Eiji Nomura',
    jp: '野村英二',
    crew: 'Crane driver, night shift',
    car: 'raiden',
    look: { paint: 2, wheels: 2, wing: 1, glow: 0 },
    lines: [
      'From my cab I can see who lifts off on the bridge.',
      'Forty metres up, all night. Down here I like things low.',
      'The ship leaves at dawn. Half of these cars with it, one day.',
    ],
  },
  {
    name: 'Rika and Yoko',
    jp: '里香と洋子',
    crew: 'Drove out from Yokohama',
    car: 'kagero',
    look: { paint: 5, wheels: 1, wing: 2, glow: 3 },
    lines: [
      'We only came for the vending machines. That was at ten.',
      'Somebody said the police close the gate at one. Do they?',
      'Play that tape again. The one with the saxophone.',
    ],
  },
  {
    name: 'Old Tabata',
    jp: '田畑さん',
    crew: 'Has a folding chair in the boot',
    car: 'suisei',
    look: { paint: 0, wheels: 0, wing: 0, glow: 0 },
    lines: [
      'I have sat in this bay every Saturday since the bridge opened.',
      'Listen. That one has a cam in it. That one is lying.',
      'Tea? I have a second cup somewhere.',
    ],
  },
  {
    name: 'Shun Okabe',
    jp: '岡部俊',
    crew: 'Takes photographs, sells none',
    car: 'tsubame',
    look: { paint: 6, wheels: 2, wing: 0, glow: 1 },
    lines: [
      'Stand still. No, the car. You can move.',
      'Sodium light is kind to red paint and cruel to everything else.',
      'One roll a night. Tonight I have used six frames on a lorry.',
    ],
  },
];
// now and then
const RARE = {
  name: 'The woman from the ship',
  jp: '船から来た人',
  crew: 'Her car came in a container',
  car: 'gekko',
  look: { paint: 7, wheels: 2, wing: 2, glow: 4 },
  rare: true,
  lines: [
    'It cleared customs this afternoon. I have not been home yet.',
    'Left hooker. Do not ask what the paperwork cost.',
    'One night here, then it goes under a sheet for ten years.',
  ],
};
const PRAISE = [
  'That is worth the toll on its own.',
  'Somebody open the bonnet. I want to see.',
  'Good. Park it under the mast, where the light is.',
];

/** Work in the car, as at the bay, and a little more for having brought it all the way out here */
function judge(car) {
  const parts = PART_IDS.reduce((n, p) => n + (car?.parts?.[p] || 0), 0),
    looks = ['wheels', 'wing', 'glow'].reduce((n, k) => n + (car?.look?.[k] ? 1 : 0), 0),
    story = history.storyFans(car);
  return { parts, looks, story, fans: 30 + 8 * parts + 10 * looks + story };
}

/** The bays of the rows that are free for tonight's cars: [u, v, nose towards -v or +v]. u along the aisle from the ring,
 *  v out from it towards the rest house. Clear of the ring and of where the camera stands */
function bays() {
  const w = road.half(AT),
    list = [];
  for (const side of [1, -1])
    for (let s = bayAt(SPAN[0]); s < SPAN[1]; s += BAY) {
      const u = s - AT;
      // (the ring's cars reach into the bays on the rest house's side; on the island's side the camera stands)
      if (Math.abs(u) < (side > 0 ? 11.5 : 12)) continue;
      list.push([u, side * (w + DEEP / 2), side]);
    }
  return list;
}

/** What the meet adds to the car park: lamps for the cars in the ring, cones, a row of folding chairs, a radio */
function scene({ m, g, lamp, pool, stand }) {
  // the masts are the district's; these are their light on the ring, and the rest house's glow on its near side
  lamp(0, 9, -2, '#e6ecff', 30, 1.5, 0.75);
  lamp(-13, 7, 4, '#ffd9a0', 24, 0.9, 0.6);
  lamp(13, 7, 4, '#ffd9a0', 24, 0.9, 0.6);
  lamp(0, 3.2, 19, '#ffe2b0', 22, 1.1, 0.4);
  lamp(-4, 3, -9, '#8ab8ff', 14, 0.6);
  lamp(7, 3, -8, '#ff6a9a', 13, 0.5);
  // and on the rows to either side
  for (const [u, v] of [
    [-25, 11],
    [25, 11],
    [-25, -11],
    [25, -11],
  ])
    lamp(u, 8, v, '#ffc070', 26, 1.1, 0.7);
  pool(0, 0, 12, 12, '#e6ecff', 0.05);
  // cones round the ring, so that nobody parks in it, and somebody's chairs
  for (const [u, v] of [
    [-15.5, 6.5],
    [15.5, 6.5],
    [-14, -6.5],
    [14, -6.5],
  ]) {
    m.set('#20202a').box(-v, 0, -u, 0.36, 0.05, 0.36);
    m.set('#ff6a22', 0.45).cyl(-v, 0.05, -u, 0.15, 0.03, 0.55, 8);
    m.set('#f4f0e8', 0.6).cyl(-v, 0.24, -u, 0.112, 0.085, 0.1, 8);
  }
  for (const u of [-2.4, -1.5])
    stand(u, 15.2, () => {
      m.set('#3a6a8a', 0.1).box(0, 0.4, 0, 0.5, 0.05, 0.45).box(0, 0.45, -0.24, 0.5, 0.42, 0.04);
      m.set('#8a8c98').box(-0.22, 0, 0, 0.04, 0.4, 0.4).box(0.22, 0, 0, 0.04, 0.4, 0.4);
    });
  // a radio cassette on a crate, its dial alight
  stand(1.2, 15.4, () => {
    m.set('#6a4a2c', 0.1).box(0, 0, 0, 0.6, 0.38, 0.42);
    m.set('#2a2a34', 0.1, 0.3).box(0, 0.38, 0, 0.56, 0.24, 0.16);
    m.set('#ffcf6a', 2.2).box(0, 0.5, 0.085, 0.2, 0.05, 0.01, '');
  });
  g.set('#ffcf6a', 0.25, 0, 1);
}

/** Tonight's cars in the rows: one mesh, made again at each visit and thrown away with the place */
function rows(meet) {
  const old = meet.group.getObjectByName('rows');
  if (old) {
    old.geometry.dispose();
    meet.group.remove(old);
  }
  // (three.js draws a name for every mesh from Math.random: the traffic's chance must not move)
  const chance = Math.random,
    r = rng(((meet.seed ?? Math.round(meet.C.career.state.stats.km * 10)) + 7919 * (meet.seed == null ? meet.visits : 0)) | 0),
    m = new Mesher(),
    free = bays(),
    turn = new THREE.Matrix4();
  Math.random = r;
  // a different number every night, never fewer than two thirds of them
  const n = Math.min(free.length, ROWS - ((r() * 9) | 0));
  for (let i = free.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [free[i], free[j]] = [free[j], free[i]];
  }
  let lamps = 0;
  for (const [u, v, side] of free.slice(0, n)) {
    const nose = r() < 0.7 ? 1 : -1, // most have backed in
      yaw = (side > 0 ? -1 : 1) * (Math.PI / 2) + (nose > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.08;
    m.at(
      turn
        .makeRotationY(yaw)
        .setPosition(-(v + (r() - 0.5) * 0.5), 0, -u)
        .premultiply(meet.M),
    );
    lowCar(m, PAINTS[(r() * PAINTS.length) | 0], r, 3.9 + r() * 0.9);
    // a few have their side lamps on
    if (r() < 0.3 && lamps++ < 9) for (const x of [-0.62, 0.62]) m.set('#ffe8c0', 2.4).box(x, 0.55, -2.2, 0.26, 0.1, 0.04, 'd');
  }
  const o = new THREE.Mesh(m.build(), meet.mat);
  o.name = 'rows';
  meet.group.add(o);
  Math.random = chance;
  meet.parked = n;
}

export const DAIKOKU_MEET = {
  id: 'meet-daikoku',
  name: 'Daikoku PA',
  jp: '大黒パーキング',
  s: AT,
  lat: 0, // the ring stands in the aisle itself
  yaw: 0, // u runs along the aisle, v out towards the rest house
  shownKey: 'shownPier',
  blurb: 'Under the ramps of the Wangan. Sodium light, canned coffee, and every bay taken by one o’clock.',
  sub: n => `${n} cars in the ring, the rows are full`,
  talk: {},
  regulars: REGULARS,
  rare: RARE,
  least: 2,
  praise: PRAISE,
  poses: ['stand', 'hip', 'can', 'can', 'squat'],
  more: ['cross', 'sit'],
  coats: [
    ['#2a3a5a', '#16161e'],
    ['#6a2a2a', '#1a1a20'],
    ['#d8d0c0', '#22283a'],
    ['#2c4a3a', '#141418'],
    ['#4a4458', '#101016'],
  ],
  hair: ['#14100e', '#2a1a12', '#101018', '#3a2416', '#14100e'],
  caps: [null, null, '#1c4a9a', null, '#e8e4dc'],
  // there is no highway down here: a race for money is run on the loop
  loop: { di: 2, road: 'bay', s: 1500, lat: -5.4 },
  build: scene,
  judge,
  hint: w => `Part levels ${w.parts}, changes to the look ${w.looks}${w.story ? ', and a story' : ''}. Out here they look closely.`,
  /** The ring from the island between the aisles, the rest house behind it. A tall screen looks along the aisle */
  whole(tall, sway, bob) {
    const q = sway * 0.12 + (tall ? 1.1 : 0),
      r = tall ? 25 : 22;
    return {
      from: [Math.sin(q) * r - (tall ? 0 : 1), (tall ? 12 : 6.2) + bob * 0.2, 3 - Math.cos(q) * r],
      to: [0, tall ? -0.5 : 1.2, tall ? 3 : 6],
      fov: tall ? 70 : 60,
    };
  },
  /** People at the vending machines and the counter, and on the chairs */
  extras(put, r) {
    put('sit', -2.4, 15.2, 0, 0);
    if (r() < 0.7) put('sit', -1.5, 15.2, 0, 0);
    put('can', -24 + r() * 3, 20.6, -24, 23);
    put('stand', -21 + r() * 2, 20.9, -24, 23);
    put('cross', 19 + r() * 3, 21, 20, 23);
    if (r() < 0.6) put('hip', 23 + r() * 2, 20.7, 22, 23);
    put('squat', 15.8, 7.4, 0, 0);
  },
  /** Coming and going: tonight's rows */
  around(meet, on) {
    const usual = meet.C.E.worlds()[SHOP_DI]?.usual;
    if (usual) usual.visible = !on; // the cars of a night without a meet
    if (on) rows(meet);
  },
};
