// Car meets: a place to park, built on the first visit. Cars under lamps, the people round them, a camera that drifts
// and steps from car to car, and the screens that go with it (made by menu.js). Each meet is data (PLACES): where it is,
// who may come, what they say, its lamps and how it is built. The first is here, the second in meet-roof.js.
// Deck space used below: u metres forward along the road, v metres out from it, y up. The centre of the aisle is 0, 0.
import { THREE, U, Mesher, Atlas, NL, V3, clamp, lin, nightMaterial, glowMaterial, rng } from './kit.js';
import { roadMaterial } from './road.js';
import * as history from './history.js';
import { NAMES } from './history-ui.js';
import { ROOF } from './meet-roof.js';
import { DAIKOKU_MEET } from './meet-daikoku.js';
import { PART_IDS, EVENTS, RIVALS, SHOPS, rivalsFor, ratingFor, barsFor } from './career.js';
import { spoken } from './rep.js';

export const NIGHT_KM = 10; // after showing your car, drive this far and it is another night
const RADIUS = 10.5, // the cars stand on an arc round it
  SLOTS = [0, -34, 34, -68, 68, -102, 102, -136].map(a => (a * Math.PI) / 180),
  SODIUM = '#ffac52';

// ---------------------------------------------------------------- who says what
// hello: they do not know you yet; beaten: you have beaten them; lost: they have beaten you; same: you drive their model
const talk = (hello, beaten, lost, same) => ({ hello, beaten, lost, same });
const TALK = {
  riku: talk(
    'Shh. My boss thinks I am asleep.',
    'You again. I have been practising on the way to work.',
    'Did you see that? I mean, good race.',
    'Same car. Yours sounds like it eats better.',
  ),
  taichi: talk(
    'I closed the stall early. Do not tell the regulars.',
    'You beat me fair. The egg offer still stands.',
    'Slow cooking, fast driving. You can learn both.',
    'A Momo too? We should park them like a pair of dumplings.',
  ),
  saeko: talk(
    'Twelve hours on the ward. This is how I sit down.',
    'I replay that last bend on my breaks.',
    'Drink some water. You looked tense out there.',
    'Matching cars. People will think we planned it.',
  ),
  nao: talk(
    'I brought the van smell with me. Lilies. Sorry.',
    'Next time I will not be carrying two crates of irises.',
    'You rush your corners. Flowers would not survive it.',
    'You have a Tsubame as well. Mind the clutch in third.',
  ),
  mari: talk(
    'Listen. The whole bridge hums in B flat.',
    'You found the beat before I did. Rude.',
    'You came in early on every corner.',
    'Another Tsubame. A duet, then.',
  ),
  hideo: talk(
    'This lot used to be a bus turnaround. I parked it for years.',
    'I have retired from many things. Not from a rematch.',
    'Patience. The road does not move. Learn it.',
    'A Royale. A sensible choice, young driver.',
  ),
  gen: talk(
    'No fares tonight. Sit, the bonnet is warm.',
    'Boss, you owe me a coffee for making it look easy.',
    'I could have taken you with the meter running.',
    'A Royale of your own. Now you only need a cap and gloves.',
  ),
  yuki: talk(
    'We are on air at two. Say something I can use.',
    'I told the listeners about you. They want a name.',
    'A caller asked who was behind me. I said, nobody.',
    'A Kagero like mine. The listeners will mix us up.',
  ),
  jun: talk(
    'See that blue tube? Mine. The pink one next to it, not mine.',
    'Fine. You are brighter. For now.',
    'Stick to the dark. It suits you.',
    'Same shell as mine. Yours needs more light.',
  ),
  kaoru: talk(
    'I shake drinks all night. Out here nothing has to move.',
    'You were smooth. I would put it on the menu.',
    'Bitter, was it? It gets easier.',
    'Two Kageros. Same bottle, different pour.',
  ),
  shin: talk(
    'I am on call. If I leave quickly, it is not you.',
    'I went over it twice. You made no mistake to work with.',
    'You were slightly late everywhere. Fixable.',
    'A Raiden. Check your oil. I mean it.',
  ),
  emi: talk(
    'I sketch the skyline from here. Third one from the left is wrong.',
    'You cut my curve in half. I am redrawing it.',
    'The line was there. You drove beside it.',
    'A Suisei. You have an eye, or a rich uncle.',
  ),
  tetsuya: talk(
    'Lane two is being relaid on Friday. Enjoy it while it lasts.',
    'You drive my road better than I do.',
    'My road. My hours. Come back when you know it.',
    'A Raiden. Then you know what she wants: room.',
  ),
  isao: talk(
    'Do not touch the bonnet. It is hot, and it is older than you.',
    'I went home and checked the jets. They were right. You were better.',
    'Forty years she and I have practised that. Come again.',
    'A Fubuki. Then you know about cold mornings.',
  ),
  chiaki: talk(
    'Good evening. Mind the paint, it has had a longer night than you.',
    'You went by on the long straight. I poured myself the good one afterwards.',
    'Fifth gear is patience. Come and sit in it some time.',
    'A Miyabi. Then you also dislike arriving.',
  ),
  kuga: talk(
    'Evening. Look all you like. Yes, the engine is at the wrong end.',
    'You kept your foot in where I lifted. I have told customers that for years.',
    'Slow in, and then do not change your mind. That is the whole car.',
    'A Falkner. Then you have met the back of it too.',
  ),
  natsuki: talk(
    'Evening. Mind the mud flaps. They are the only soft part of the car.',
    'You came past before I had turned the page. Nobody does that.',
    'I have your line written down now. Page nine, in pencil.',
    'An Oni. Then you know about four thousand. Welcome.',
  ),
  ginji: talk(
    'Evening. I brought a crate of hot spring eggs. Take one, they are still warm.',
    'You were past me before the bridge. I told my mother it was the fog.',
    'I have started leaving the inn early to practise. Do not tell the guests.',
    'A Raiden. Good. Then you get home when it snows.',
  ),
  sayo: talk(
    'Stay a while. The moon is doing something.',
    'I have been thinking about that corner all week.',
    'You were close. The city noticed.',
    'A Gekko. Not many people are that lonely.',
  ),
};
// people who come to look and be looked at: no races, only talk
const REGULARS = [
  {
    name: 'Kazu Ebina',
    jp: '海老名和',
    crew: 'Fills the vending machines',
    car: 'royale',
    look: { paint: 0, wheels: 0, wing: 0, glow: 0 },
    lines: [
      'Corn soup is sold out again. It was that kind of week.',
      'I stock the machine at one, then I stay. Do not tell.',
      'Whoever keeps buying melon soda at four: thank you.',
    ],
  },
  {
    name: 'Rumi Hayashi',
    jp: '林るみ',
    crew: 'Night radio listener',
    car: 'momo',
    look: { paint: 6, wheels: 1, wing: 0, glow: 0 },
    lines: [
      'I drive here to get the good reception.',
      'They played that song about the harbour twice. I cried twice.',
      'I do not race. I like the sound of you all leaving.',
    ],
  },
  {
    name: 'Mr. Murakami',
    jp: '村上',
    crew: 'Retired, cannot sleep',
    car: 'tsubame',
    look: { paint: 3, wheels: 0, wing: 1, glow: 0 },
    lines: [
      'The bay had no lights when I was your age. Well. Fewer.',
      'My wife thinks I am buying cigarettes. It has been two hours.',
      'Look after your tyres and they will look after you.',
    ],
  },
  {
    name: 'Aya and Mio',
    jp: '彩と美緒',
    crew: 'Just off the late film',
    car: 'kagero',
    look: { paint: 2, wheels: 1, wing: 2, glow: 2 },
    lines: [
      'The car chase was not as good as this car park.',
      'We are deciding which of these we would be seen in.',
      'Is it true somebody does 300 on the bridge?',
    ],
  },
];
// now and then
const RARE = {
  name: 'The man in the white gloves',
  jp: '白手袋の人',
  crew: 'Nobody knows his name',
  car: 'gekko',
  look: { paint: 4, wheels: 2, wing: 2, glow: 5 },
  rare: true,
  lines: [
    'Only twelve left the factory in this colour. You are looking at one.',
    'I bring her out when the air is dry. You were lucky tonight.',
    'No, you may not sit in it. You may look as long as you like.',
  ],
};
const PRAISE = ['Somebody has been busy.', 'That is a lot of hours under one car.', 'Look at that. It is all in the details.'];

/** Shiokaze Parking: the deck over the bay */
function bayScene({ meet, world, group, atlas, m, g, lamp, box, stand, pool, bays }) {
  // the deck: the road's own wet asphalt, so it takes reflections and lamp light
  meet.ground = meet.deck(world, -23, 23, -12.6, 15.5);
  group.add(new THREE.Mesh(meet.ground.userData.geo, meet.ground));
  m.set('#3a3644', 0.04);
  box(0, -1.6, 15.75, 46.5, 1.75, 0.5);
  box(-23.25, -1.6, 1.45, 0.5, 1.75, 28.6);
  box(23.25, -1.6, 1.45, 0.5, 1.75, 28.6);
  // railing over the view
  m.set('#8a8496', 0.06, 0.5);
  for (let u = -22.5; u <= 22.5; u += 1.8) box(u, 0.1, 15.5, 0.09, 1.0, 0.09);
  for (const y of [0.62, 1.08]) box(0, y, 15.5, 45.4, 0.07, 0.11);
  bays();
  // sodium lamps
  for (const [u, v] of [
    [-13.5, 11],
    [2.5, 14.4],
    [15, 10.5],
    [-12, -8],
    [12, -8],
  ]) {
    const du = -u / Math.hypot(u, v),
      dv = -v / Math.hypot(u, v),
      hu = u + du * 1.5,
      hv = v + dv * 1.5;
    m.set('#4a4652', 0.02, 0.5).cyl(-v, 0, -u, 0.13, 0.09, 6.4, 6).bar([-v, 6.3, -u], [-hv, 6.55, -hu], 0.11);
    m.set(SODIUM, 7).box(-hv, 6.36, -hu, 0.5, 0.14, 0.5, '');
    m.set('#3a3640').box(-hv, 6.5, -hu, 0.62, 0.16, 0.62);
    meet.cone(g, -hv, 6.35, -hu, 2.9, SODIUM, 0.11);
    pool(hu, hv, 3.4, 3.4, SODIUM, 0.16);
    lamp(hu, 5.9, hv, SODIUM, 19, 2.3, 0.55);
  }

  // vending machines: two of drinks and one of noodles
  const face = (name, body, trim, rows) =>
    atlas.draw(64, 100, c => {
      c.fillStyle = body;
      c.fillRect(0, 0, 64, 100);
      c.fillStyle = trim;
      c.fillRect(3, 3, 58, 16);
      Atlas.text(c, name, 32 - Atlas.measure(name, 12) / 2, 5, body, 12);
      const can = ['#d8423c', '#f0b73f', '#3f8f6b', '#3566b8', '#e8e4da', '#7a2f45'];
      for (let j = 0; j < rows; j++) {
        c.fillStyle = '#eefaff';
        c.fillRect(4, 22 + j * 21, 56, 19);
        for (let i = 0; i < 6; i++) {
          c.fillStyle = can[(i + j * 2 + name.length) % can.length];
          c.fillRect(7 + i * 9, 25 + j * 21, 6, 10);
          c.fillStyle = 'rgba(255,255,255,.55)';
          c.fillRect(8 + i * 9, 26 + j * 21, 1, 8);
          c.fillStyle = i % 3 === 2 && j === 2 ? '#e0453c' : '#2a5ab8';
          c.fillRect(7 + i * 9, 37 + j * 21, 6, 2);
        }
      }
      c.fillStyle = '#10121c';
      c.fillRect(8, 87, 48, 9);
    });
  const drinks = face('つめたい', '#1c4a9a', '#f4f8ff', 3),
    warm = face('あったかい', '#a82c36', '#fff0d8', 3),
    noodle = face('うどん', '#e8e0c8', '#c0302a', 2);
  const vend = (u, v, rect) =>
    stand(u, v, () => {
      m.set('#2c2a36', 0.05, 0.4).box(0, 0, -0.36, 1.18, 1.96, 0.66);
      m.set('#ffffff', 0.72, 0, 1).sign(rect, 0, 0.06, 0, 1.16, 1.86);
    });
  vend(-15.4, 5.2, drinks);
  vend(-14.7, 6.5, warm);
  vend(-13.9, 7.8, noodle);
  pool(-13.6, 5.6, 2.6, 2.6, '#cfe4ff', 0.17);
  lamp(-13.8, 1.7, 5.6, '#bcd8ff', 9, 1.4);
  stand(-13, 8.9, () => m.set('#3a5a4a', 0.08).cyl(0, 0, 0, 0.27, 0.3, 0.85, 8).set('#1a1a20').cyl(0, 0.85, 0, 0.3, 0.28, 0.08, 8));

  // the rest house: windows, a noren and its name in neon
  const noren = atlas.draw(130, 40, c => {
    [...'そばうどん'].forEach((ch, i) => {
      c.fillStyle = '#1e2c6a';
      c.fillRect(i * 26, 0, 25, 40);
      Atlas.text(c, ch, i * 26 + 3, 11, '#f4ecd8', 20);
    });
    c.fillStyle = '#1e2c6a';
    c.fillRect(0, 0, 128, 7);
  });
  const open = atlas.sign('軽食コーナー', { fg: '#8ff5dc', bg: '#12202a', size: 24, sub: 'OPEN ALL NIGHT', subSize: 12 });
  stand(16.8, 6.2, () => {
    m.building(0, 0, -2.6, 8.4, 3.3, 5, { wall: '#5a4a52', style: 1, seed: 0.62, bright: 1.1, cw: 2.8, fh: 3.3 });
    m.set('#ffd9a0', 0.9).box(0, 0.05, -0.08, 2.6, 2.3, 0.06, '');
    m.set('#2a1c20').box(0, 0.05, -0.04, 0.09, 2.3, 0.05, '');
    m.set('#ffffff', 0.55, 0, 1).sign(noren, 0, 1.62, 0.06, 2.8);
    m.set('#ffffff', 2.4, 0, 1).sign(open, 0, 3.5, -0.05, 4.6);
    m.set('#6a2a30', 0.25).box(0, 2.55, 0.25, 8.6, 0.16, 0.7);
  });
  pool(14.6, 5.4, 3, 3, '#ffc478', 0.2);
  lamp(14.4, 2.2, 5.4, '#ffc478', 11, 1.8);

  // a green public telephone in its lit box
  stand(11.6, 12.2, () => {
    m.set('#8a96a0', 0.1, 0.6);
    for (const x of [-0.48, 0.48]) for (const z of [-0.48, 0.48]) m.box(x, 0, z, 0.08, 2.3, 0.08);
    m.box(0, 2.3, 0, 1.1, 0.22, 1.1);
    m.set('#dff4ff', 1.5).box(0, 2.24, 0, 0.8, 0.05, 0.8, '');
    m.set('#2f9a68', 0.5).box(0, 1.05, -0.28, 0.42, 0.5, 0.26).set('#14202a').box(0, 0, -0.3, 0.3, 1.05, 0.2);
  });
  pool(11.3, 11.8, 1.6, 1.6, '#cfeaff', 0.2);
  lamp(11.4, 2, 11.9, '#bfe4ff', 7, 1.2);

  // the name of the place on its post
  const sign = atlas.sign('潮風パーキング', { fg: '#fff4e0', bg: '#14406a', size: 30, pad: 8, sub: 'SHIOKAZE PARKING', subSize: 14 }),
    p = atlas.sign('P', { fg: '#ffffff', bg: '#1c56c8', size: 36, pad: 10 });
  stand(-8.5, 13.6, () => {
    m.set('#5a5668', 0.04, 0.4).box(-1.6, 0, -0.1, 0.16, 4.4, 0.16).box(1.6, 0, -0.1, 0.16, 4.4, 0.16);
    m.set('#ffffff', 1.1, 0, 1).sign(sign, 0, 3.1, 0, 5.4);
    m.set('#ffffff', 1.3, 0, 1).sign(p, 0, 4.55, 0, 1.3);
  });
  lamp(-8, 3.6, 12.4, '#8ab8ff', 9, 1.1);
  // benches by the rail, and a cone someone forgot
  for (const u of [-3, 7.2])
    stand(u, 13.7, () => {
      m.set('#8a5a3c', 0.12).box(0, 0.42, 0, 1.9, 0.09, 0.55).box(0, 0.62, -0.3, 1.9, 0.38, 0.07);
      m.set('#33303c').box(-0.75, 0, 0, 0.1, 0.42, 0.5).box(0.75, 0, 0, 0.1, 0.42, 0.5);
    });
  m.set('#e8602a', 0.25).cyl(-10.8, 0, 13.2, 0.24, 0.05, 0.62, 8).set('#f4f0e8', 0.4).cyl(-10.8, 0.26, 13.2, 0.151, 0.115, 0.1, 8);
  // two more lamps' worth of light on the faces of the cars
  lamp(0, 4.6, 1, '#ffb878', 15, 0.8, 0.7);
  lamp(-6, 3.4, -4, '#7a86ff', 12, 0.7);
  lamp(7, 3.4, -3, '#ff6a9a', 12, 0.55);
}

// ---------------------------------------------------------------- the places
const BAY = {
  id: 'meet-bay',
  name: 'Shiokaze Parking',
  jp: '潮風パーキング',
  lat: -36, // the aisle, metres from the middle of the road
  yaw: 0, // the deck's u runs along the road, v out from it
  shownKey: 'shown', // in the save: when the car was last shown here
  blurb: 'Engines off, lights on. The bay smells of salt and canned coffee.',
  sub: n => `${n} cars and yours`,
  talk: TALK,
  regulars: REGULARS,
  rare: RARE,
  praise: PRAISE,
  poses: ['stand', 'hip', 'can', 'can', 'squat'],
  coats: [
    ['#1c1828', '#14121c'],
    ['#4a1c2a', '#14161e'],
    ['#182c40', '#1a1814'],
    ['#4a4650', '#121018'],
    ['#242e24', '#16141c'],
  ],
  hair: ['#14100e', '#2a1a12', '#14100e', '#3a2416', '#101018'],
  build: bayScene,
  /** Work in the car: what the people here come to see */
  judge(car) {
    const w = work(car),
      story = history.storyFans(car); // a car that has been places
    return { ...w, story, fans: w.fans + story };
  },
  hint: w => `Part levels ${w.parts}, changes to the look ${w.looks}${w.story ? ', and a story' : ''}. Somebody will notice.`,
  /** The whole place from the road side: the camera and where it looks, as [u, y, v]. A tall screen looks along the row from one end */
  whole(tall, sway, bob) {
    const q = sway * 0.16 + (tall ? 1.15 : 0),
      r = tall ? 23 : 15;
    return {
      from: [Math.sin(q) * r - (tall ? 0 : 1), (tall ? 11 : 4.3) + bob * 0.2, 3 - Math.cos(q) * r],
      to: [0, tall ? -0.5 : 1.1, tall ? 3 : 4],
      fov: tall ? 68 : 52,
    };
  },
  /** and a couple watching the bay */
  extras(put, r) {
    put('lean', -0.5 + r(), 15.05, 0, 40);
    put('lean', 0.5 + r() * 0.6, 15.05, 2, 40);
    if (r() < 0.6) put('lean', -11 + r() * 3, 15.05, -11, 40);
  },
};
export const PLACES = { [BAY.id]: BAY, [ROOF.id]: ROOF, [DAIKOKU_MEET.id]: DAIKOKU_MEET };

/** Levels of parts fitted, and the looks that are not stock */
function work(car) {
  const parts = PART_IDS.reduce((n, p) => n + (car?.parts?.[p] || 0), 0),
    looks = ['wheels', 'wing', 'glow'].reduce((n, k) => n + (car?.look?.[k] ? 1 : 0), 0);
  return { parts, looks, fans: 20 + 8 * parts + 10 * looks };
}

export class Meet {
  constructor(C) {
    this.C = C;
    this.on = false;
    this.i = 0; // 0 the whole place, 1 your car, then the others
    this.list = [];
    this.visits = 0;
    this.taken = new Set(); // cars from the pool that are standing here
    this.seed = null; // tests set this to choose who is there
    this.group = null;
    this.sets = {}; // each place, built on its first visit
    this.at = null; // {s, lat}: the middle of its aisle on the road
    this.place = BAY;
    this.next = null; // tests name the place to go to
    this.gossiped = false;
    this.pool = new Set(); // rivals who may be challenged tonight
    this.ui = null; // {go, render, back, act, pop, say, sound}: menu.js, for offers that open screens of their own
    /** Buttons on a rival's car. when(rivalId) shows it, label is a string or (rivalId) => string, go(rivalId) is the press. */
    const prize = id => `Challenge · ¥${C.career.prize(id).cash.toLocaleString('en-US')}`;
    this.offers = [
      {
        id: 'tandem',
        label: () => 'Tandem on the ramps',
        when: id => !!this.tandemFor(id),
        go: id => this.ui.act('startEvent', this.tandemFor(id)),
      },
      {
        id: 'challenge',
        label: id => (this.place.loop ? prize(id).replace('Challenge', 'Loop race') : prize(id)),
        when: id => !!RIVALS[id] && this.pool.has(id),
        go: id => this.challenge(id),
      },
    ];
    this.cp = V3(0, 0, 0);
    this.cl = V3(0, 0, 0);
    this.tp = V3(0, 0, 0);
    this.tl = V3(0, 0, 0);
    this.fov = 50;
    this.t = 0;
    this.snap = true;
    this.pose = { dt: 0, t: 0, speed: 0, lights: true };
  }

  // ---------- coming and going ----------
  enter(id = this.next || (this.C.near?.kind === 'meet' ? this.C.near.id : BAY.id)) {
    const C = this.C,
      E = C.E,
      place = PLACES[id],
      spot = SHOPS.find(s => s.id === id);
    this.place = place;
    this.spot = spot;
    this.at = { s: place.s ?? spot.s, lat: place.lat };
    if (C.mode === 'roam') C.ret = { di: E.S.di, road: E.S.road, s: E.S.s, lat: C.body.lat };
    C.clearRivals();
    C.ev = null;
    C.finish = null;
    C.mode = 'show';
    C.showing = 'meet';
    C.nights.sync(); // the meet is always under a clear sky
    E.fx.clearMarkers();
    E.rain(false);
    E.S.rain = 0;
    for (const k in C.inp) C.inp[k] = 0;
    C.put(spot.di, this.at.s, this.at.lat, 0, spot.road);
    const world = E.worlds()[spot.di];
    this.build(world);
    this.group.visible = true;
    this.on = true;
    place.around?.(this, true);
    this.roads = [...(world.rms || [world.rm]), ...(this.ground ? [this.ground] : [])];
    this.visits++;
    this.lineup();
    this.i = 0;
    this.said = null;
    this.t = 0;
    this.snap = true;
    this.drag0();
  }
  leave() {
    if (!this.on) return;
    this.on = false;
    this.group.visible = false;
    this.place.around?.(this, false);
    for (const x of this.list) if (x.o && !x.me) x.o.group.visible = false;
    this.list = [];
    this.taken.clear();
  }
  /** Out of the meet through the fade, back on the road in free roam, then the battle */
  challenge(id) {
    const name = RIVALS[id].name,
      to = this.place.loop;
    // no highway battle on a roof: leaving puts you down on the loop, and it starts there
    if (to) this.C.ret = { ...to };
    this.ui.act('resume', () => {
      if (!this.C.battle.challenge(id)) this.ui.pop(`${name} is not up for it just now`, 'warn');
    });
  }
  /** The drift for two this rival can be asked for from here, if you have come far enough */
  tandemFor(id) {
    const ev = this.place.tandem?.[id],
      c = this.C.career;
    return ev && c.status(ev).status !== 'locked' && c.eligible(ev).ok ? ev : null;
  }
  drag0() {
    Object.assign(this.C.E.rig.drag, { x: 0, y: 0, t: 0, zoom: 1 });
  }
  step(d) {
    const n = this.list.length + 1;
    this.i = (this.i + d + n) % n;
    this.said = null; // what somebody said about your car
    this.drag0();
  }
  /** The car on screen, or null for the whole place */
  get now() {
    return this.list[this.i - 1] || null;
  }

  // ---------- who is there ----------
  lineup() {
    const C = this.C,
      career = C.career,
      r = rng(this.seed ?? (Math.random() * 1e9) | 0),
      shuffle = a => {
        for (let i = a.length - 1; i > 0; i--) {
          const j = (r() * (i + 1)) | 0;
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      chapter = career.chapter();
    const pool = new Set(rivalsFor(chapter));
    for (let n = chapter - 1; pool.size < 6 && n > 0; n--) rivalsFor(n).forEach(id => pool.add(id));
    // whoever has a car of yours to win back comes first, whatever the chapter: this is the only place to ask them
    const holds = new Set(career.state.slip?.lost.filter(x => !x.tried).map(x => x.r));
    holds.forEach(id => pool.add(id));
    const place = this.place;
    this.pool = pool;
    const rivals = place.rivals
        ? place.rivals(pool, holds, r, shuffle, chapter)
        : shuffle([...pool])
            .sort((a, b) => holds.has(b) - holds.has(a))
            .slice(0, 4 + ((r() * 3) | 0)),
      others = Math.min(7, rivals.length + (place.least || 1) + (r() < 0.45 ? 1 : 0)),
      rare = r() < 1 / 6,
      regulars = shuffle([...place.regulars]).slice(0, others - rivals.length);
    if (rare) regulars[0] = place.rare;
    const guests = shuffle([
      ...rivals.map(id => ({ id, ...RIVALS[id], ...career.rivalCar(id) })),
      ...regulars.map(g => ({ ...g, id: null, parts: {}, line: g.lines[(r() * g.lines.length) | 0] })),
    ]);
    const me = career.state.current,
      mine = { me: true, id: null, car: me, parts: career.state.cars[me].parts, look: career.state.cars[me].look };
    this.list = [mine, ...guests];
    this.list.forEach((x, i) => {
      const a = SLOTS[i],
        u = Math.sin(a) * RADIUS,
        v = Math.cos(a) * RADIUS,
        nose = x.me ? 1 : r() < 0.62 ? 1 : -1; // 1 faces the aisle, -1 backed out to the view
      x.u = u;
      x.v = v;
      x.in = [-Math.sin(a), -Math.cos(a)]; // towards the aisle
      x.side = r() < 0.5 ? 1 : -1; // which side of the car the camera takes
      x.face = [x.in[0] * nose, x.in[1] * nose];
      const turn = (r() - 0.5) * 0.16,
        c = Math.cos(turn),
        s = Math.sin(turn);
      x.face = [x.face[0] * c - x.face[1] * s, x.face[0] * s + x.face[1] * c];
      // the road's own heading: 0 is along it, positive turns towards +lat, which is -v
      const psi = Math.atan2(-x.face[1], x.face[0]);
      if (x.me) {
        C.put(this.spot.di, this.at.s, this.at.lat, 0, this.spot.road);
        C.body.psi = psi - this.place.yaw;
        C.sync(0);
        x.o = C.E.hero();
        this.settle(x);
      } else {
        x.o = C.poolCar(x.car); // the races' own cars, so none is built twice
        this.taken.add(x.o);
        x.o.setLook(x.look || {});
        x.o.setParts(x.id && !Object.keys(x.parts || {}).length ? career.rivalParts() : x.parts || {});
        x.o.group.visible = true;
        this.world(u, 0, v, x.o.group.position);
        x.o.group.rotation.set(0, this.yaw - psi, 0);
        x.o.update(this.pose);
      }
    });
    this.gossip();
    this.furnish(r);
  }
  /** Something said once: a regular who has a story only for some drivers */
  gossip() {
    const g = this.place.gossip;
    if (!g || this.gossiped || !g.when(this.C.career)) return;
    const x = this.list.find(y => y.name === g.name);
    if (!x) return;
    x.line = g.line;
    this.gossiped = true;
  }
  /** The player's car stands on the deck by the road's own reckoning, which curves: put it exactly in its bay */
  settle(x) {
    const s = this.C.E.S,
      path = this.path;
    // the deck is flat and straight and the road is not: walk s and lat until the car is where the bay is painted
    const want = this.world(x.u, 0, x.v, this.tp);
    let q = s.s,
      lat = s.lat;
    for (let i = 0; i < 4; i++) {
      const p = path.at(q),
        dx = want.x - p.x,
        dz = want.z - p.z;
      q += dx * Math.sin(p.a) - dz * Math.cos(p.a);
      lat = dx * Math.cos(p.a) + dz * Math.sin(p.a);
    }
    const psi = this.C.body.psi + path.at(this.at.s).a - path.at(q).a;
    this.C.body.place(q, lat, 0);
    this.C.body.psi = psi;
    this.C.sync(0);
  }
  world(u, y, v, out) {
    return out.set(-v, y, -u).applyMatrix4(this.M);
  }

  // ---------- what the screen says ----------
  line(x) {
    if (x.me) return null;
    if (!x.id) return x.line;
    const about = spoken(this.C.career.state, x.id, this.visits); // your name (js/rep.js)
    if (about) return about;
    const career = this.C.career,
      t = this.place.talk[x.id] || TALK[x.id],
      rec = career.record(x.id),
      duel = EVENTS.some(e => e.type === 'duel' && e.rivals[0] === x.id && career.state.done[e.id]),
      won = rec.won + (duel ? 1 : 0);
    if (won && won >= rec.lost) return t.beaten;
    if (rec.lost) return t.lost;
    return career.state.current === x.car ? t.same : t.hello;
  }
  work() {
    return this.place.judge(this.C.career.car);
  }
  canShow() {
    const s = this.C.career.state,
      was = s[this.place.shownKey];
    return was == null || s.stats.km - was >= NIGHT_KM;
  }
  /** Once a night: fans for the work in your car. Returns {fans, who, text} or null. */
  show() {
    if (!this.canShow()) return null;
    const C = this.C,
      s = C.career.state,
      w = this.work(),
      { fans } = w;
    s.fans += fans;
    s[this.place.shownKey] = s.stats.km;
    C.save();
    const near = this.list.filter(x => !x.me && !x.rare),
      who = near[this.visits % near.length],
      about = history.talking(C.career.car, this.visits), // something real from its book, when it has one
      praise = this.place.praises?.(w, this.visits);
    return {
      fans,
      who: who.name,
      text:
        praise ||
        (about ? history.remark(about, NAMES, C.career.car.tale.s) : this.place.praise[(this.visits + fans) % this.place.praise.length]),
    };
  }
  clock() {
    const m = Math.floor(this.C.E.S.clock);
    return `${Math.floor(m / 60) % 5 || 12}:${String(m % 60).padStart(2, '0')} a.m.`;
  }

  // ---------- the camera and the lights ----------
  /** After the car camera has had its say: w, h are the stage in CSS pixels */
  aim(cam, dt, w, h) {
    const E = this.C.E,
      d = E.rig.drag,
      x = this.now,
      aspect = w / h,
      tall = aspect < 0.8,
      tp = this.tp,
      tl = this.tl;
    this.t += dt;
    const sway = Math.sin(this.t * 0.19),
      bob = Math.sin(this.t * 0.13 + 1);
    let fov;
    if (!x) {
      const w = this.place.whole(tall, sway, bob);
      this.world(...w.from, tp);
      this.world(...w.to, tl);
      fov = w.fov;
    } else {
      const to = Math.atan2(x.in[0], x.in[1]),
        orbit = this.looking;
      const a = to + x.side * 0.62 + (orbit ? d.x : sway * 0.11),
        // close up, the way round stays inside the neighbouring bays
        dist = orbit ? (tall ? 7.4 : 5) * clamp(d.zoom, 0.75, 1.15) : (tall ? 8.4 : 6.3) * (1 - 0.03 * bob),
        // a tall screen stands further off, so it looks down over the neighbouring cars
        y = orbit ? clamp((tall ? 2.8 : 1.6) + d.y * 3, 0.35, 4.6) : 1.25 + bob * 0.06;
      this.world(x.u + Math.sin(a) * dist, y, x.v + Math.cos(a) * dist, tp);
      this.world(x.u, 0.68, x.v, tl);
      fov = tall ? clamp((2 * Math.atan(0.3 / aspect) * 180) / Math.PI, 42, orbit ? 76 : 70) : orbit ? 46 : 42;
    }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * (this.looking ? 8 : 2.6));
    if (this.snap) {
      this.cp.copy(tp);
      this.cp.y += 1.6; // come down into it
      this.cl.copy(tl);
      this.fov = fov;
      this.snap = false;
    } else {
      this.cp.lerp(tp, k);
      this.cl.lerp(tl, k);
      this.fov += (fov - this.fov) * k;
    }
    cam.position.copy(this.cp);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.cl);
    cam.fov = this.fov;
    cam.updateProjectionMatrix();
    // the picture sits clear of the text: these must agree with meet.css
    const low = h <= 520 && !tall,
      lift = low ? 0 : tall ? -0.3 : -0.2,
      shift = low ? Math.min(0.4, 280 / w) : 0;
    cam.projectionMatrix.elements[8] += shift;
    cam.projectionMatrix.elements[9] += lift;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uHeadCol.value.multiplyScalar(0.22); // parked: the lamps light the place, not one pair of headlights
    this.pose.dt = dt;
    this.pose.t = E.S.t;
    for (const c of this.list) if (!c.me) c.o.update(this.pose);
    this.place.live?.(this, dt);
  }
  /** The dozen lamps of the car park */
  lamps() {
    for (let i = 0; i < NL; i++) {
      const l = this.lights[i],
        p = U.uLamp.value[i],
        q = U.uLampCol.value[i];
      if (!l) {
        p.set(0, -99, 0, 0.1);
        q.set(0, 0, 0, 0);
        continue;
      }
      p.set(l.x, l.y, l.z, l.r);
      q.set(l.c[0], l.c[1], l.c[2], l.down);
    }
  }

  // ---------- the place itself, made once ----------
  build(world) {
    this.path = world.path;
    const have = this.sets[this.place.id];
    if (have) return Object.assign(this, have);
    const { s: s0, lat } = this.at,
      M = world.path.frame(s0, lat, 0, this.place.yaw).clone(),
      group = new THREE.Group(),
      atlas = new Atlas(512),
      mat = nightMaterial({ map: atlas.tex }),
      glow = glowMaterial(),
      m = new Mesher().at(M),
      g = new Mesher().at(M);
    Object.assign(this, { M, group, mat, lights: [], ground: null, anim: null, yaw: -world.path.at(s0).a + this.place.yaw });
    const lamp = (u, y, v, color, reach, power, down = 0) => {
      const p = this.world(u, y, v, V3(0, 0, 0));
      this.lights.push({ x: p.x, y: p.y, z: p.z, r: reach, c: lin(color).map(c => c * power * 2.2), down });
    };
    // deck space to the mesher's own: x = -v, z = -u
    const box = (u, y, v, w, h, d, faces) => m.box(-v, y, -u, d, h, w, faces);
    const flat = (mesh, u0, v0, u1, v1, y, uv) => mesh.quad([-v0, y, -u0], [-v0, y, -u1], [-v1, y, -u1], [-v1, y, -u0], uv);
    /** turned to face the aisle, or to (lu, lv) */
    const stand = (u, v, fn, lu = 0, lv = 0) => {
      m.move(-v, 0, -u, Math.atan2(v - lv, u - lu));
      fn();
      m.pop();
    };
    const pool = (u, v, rx, rz, color, k, y = 0.012) => {
      g.set(color, k, 0, 1);
      flat(g, u - rz, v - rx, u + rz, v + rx, y);
    };
    /** bays and wheel stops round the aisle */
    const bays = (paint = '#b9b3c4') => {
      for (let i = 0; i < SLOTS.length; i++) {
        const a = SLOTS[i];
        m.move(-Math.cos(a) * RADIUS, 0, -Math.sin(a) * RADIUS, Math.atan2(Math.cos(a), Math.sin(a)));
        m.set(paint, 0.05);
        for (const x of [-1.55, 1.55])
          m.quad([x - 0.06, 0.008, 2.7], [x + 0.06, 0.008, 2.7], [x + 0.06, 0.008, -2.4], [x - 0.06, 0.008, -2.4]);
        m.set('#8a8090', 0.04).box(-0.62, 0, -2.75, 0.55, 0.13, 0.2).box(0.62, 0, -2.75, 0.55, 0.13, 0.2);
        m.pop();
      }
    };
    this.place.build({ meet: this, world, M, group, atlas, mat, glow, m, g, lamp, box, flat, stand, pool, bays });
    group.add(m.mesh(mat));
    const gm = g.mesh(glow);
    gm.renderOrder = 10;
    group.add(gm);
    this.people(glow);
    this.C.E.scene.add(group);
    const { yaw, lights, ground, anim, folk, crowd, pools } = this;
    this.sets[this.place.id] = { M, group, mat, yaw, lights, ground, anim, folk, crowd, pools };
    if (world.far) {
      // a place of the big map is taken down when the player is far away: its meet goes with it
      const { id } = this.place,
        gone = world.gone;
      world.owns.push(atlas.tex);
      world.gone = () => (gone?.(), this.forget(id));
    }
  }
  /** Give back everything a meet's place has on the card; the next visit builds it again */
  forget(id) {
    const set = this.sets[id];
    if (!set) return;
    delete this.sets[id];
    const mats = new Set();
    set.group.traverse(o => {
      o.geometry?.dispose();
      if (o.material) mats.add(o.material);
    });
    for (const m of mats) m.dispose();
    this.C.E.scene.remove(set.group);
    if (this.group === set.group) this.group = null;
  }
  /** A flat sheet that the road shader draws as open asphalt: lat 5 has no paint on it, and s runs with u */
  deck(world, u0, u1, v0, v1) {
    const P = [],
      T = [],
      N = [],
      I = [],
      w = V3(0, 0, 0),
      n = 12,
      k = 8;
    for (let j = 0; j <= k; j++)
      for (let i = 0; i <= n; i++) {
        const u = u0 + ((u1 - u0) * i) / n,
          v = v0 + ((v1 - v0) * j) / k;
        this.world(u, 0, v, w);
        P.push(w.x, 0, w.z);
        T.push(5, this.at.s + u);
        N.push(0, 1, 0);
      }
    for (let j = 0; j < k; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i,
          b = a + 1,
          c = a + n + 1,
          d = c + 1;
        I.push(a, b, c, b, d, c);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    geo.setIndex(I);
    geo.computeBoundingSphere();
    const mat = roadMaterial(world.def, world.path, []);
    mat.side = THREE.DoubleSide;
    mat.userData.geo = geo;
    return mat;
  }
  /** A faint shaft of light under a lamp head */
  cone(g, x, y, z, r, color, k) {
    const n = 10;
    g.set(color, k, 1.6, 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832,
        p = (q, rr, yy) => [x + Math.cos(q) * rr, yy, z + Math.sin(q) * rr];
      g.quad(p(a, r, 0.05), p(b, r, 0.05), p(b, 0.18, y), p(a, 0.18, y));
    }
  }

  // ---------- people ----------
  people(glow) {
    const { coats, hair, caps } = this.place,
      poses = ['stand', 'hip', 'can', 'squat', 'lean', ...(this.place.more || [])];
    this.folk = {};
    for (const pose of poses)
      this.folk[pose] = coats.map(([coat, legs], n) => {
        const m = new Mesher(),
          squat = pose === 'squat',
          rail = pose === 'lean',
          sit = pose === 'sit',
          hip = squat ? 0.42 : sit ? 0.5 : 0.86,
          skin = '#8a6250',
          fwd = rail ? -0.22 : squat ? -0.12 : 0,
          chest = [0, hip + 0.56, fwd];
        m.set(legs, 0.02);
        for (const s of [-1, 1])
          if (squat) m.bar([s * 0.12, 0.42, 0.05], [s * 0.2, 0.5, -0.32], 0.15).bar([s * 0.2, 0.5, -0.32], [s * 0.2, 0.03, -0.24], 0.13);
          else if (sit)
            m.bar([s * 0.11, hip, 0], [s * 0.15, 0.48, -0.42], 0.16).bar([s * 0.15, 0.48, -0.42], [s * 0.17, 0.03, -0.46], 0.13);
          else m.bar([s * 0.11, hip, 0], [s * (pose === 'hip' ? 0.2 : 0.13), 0.04, s > 0 && rail ? 0.22 : 0], 0.16);
        m.set('#14121a', 0.02);
        for (const s of [-1, 1]) m.box(s * (pose === 'hip' ? 0.2 : 0.13), 0, squat ? -0.28 : sit ? -0.5 : -0.05, 0.14, 0.08, 0.27);
        // jacket with the shoulders of the decade
        m.set(coat, 0.04, 0.18)
          .bar([0, hip - 0.04, 0.01], [0, hip + 0.3, fwd * 0.5], 0.33)
          .bar([0, hip + 0.28, fwd * 0.5], chest, 0.4)
          .bar([-0.27, hip + 0.52, fwd], [0.27, hip + 0.52, fwd], 0.19);
        for (const s of [-1, 1]) {
          const a = [s * 0.27, hip + 0.5, fwd];
          if (pose === 'can' && s > 0)
            m.set(coat, 0.04, 0.18)
              .bar(a, [0.33, hip + 0.2, -0.04], 0.11)
              .bar([0.33, hip + 0.2, -0.04], [0.14, hip + 0.42, -0.25], 0.09);
          else if (pose === 'hip' && s < 0)
            m.set(coat, 0.04, 0.18)
              .bar(a, [-0.45, hip + 0.22, 0], 0.11)
              .bar([-0.45, hip + 0.22, 0], [-0.2, hip + 0.03, 0], 0.09);
          else if (rail)
            m.set(coat, 0.04, 0.18)
              .bar(a, [s * 0.24, 1.14, -0.3], 0.1)
              .bar([s * 0.24, 1.14, -0.3], [s * 0.02, 1.15, -0.45], 0.09);
          else if (pose === 'cross')
            m.set(coat, 0.04, 0.18)
              .bar(a, [s * 0.31, hip + 0.24, -0.06], 0.11)
              .bar([s * 0.31, hip + 0.24, -0.06], [-s * 0.12, hip + 0.3 + s * 0.03, -0.23], 0.09);
          else if (pose === 'sweep')
            m.set(coat, 0.04, 0.18)
              .bar(a, [s * 0.24, hip + 0.22, -0.16], 0.11)
              .bar([s * 0.24, hip + 0.22, -0.16], [0.04, hip + 0.18 + s * 0.1, -0.36], 0.09);
          else if (squat || sit)
            m.set(coat, 0.04, 0.18)
              .bar(a, [s * 0.3, hip + 0.18, -0.2], 0.11)
              .bar([s * 0.3, hip + 0.18, -0.2], [s * 0.12, hip + 0.13, -0.42], 0.09);
          else
            m.set(coat, 0.04, 0.18)
              .bar(a, [s * 0.33, hip + 0.22, 0.02], 0.11)
              .bar([s * 0.33, hip + 0.22, 0.02], [s * 0.2, hip + 0.02, -0.04], 0.09);
        }
        if (pose === 'can') m.set('#e8423c', 0.8).cyl(0.13, hip + 0.4, -0.27, 0.035, 0.035, 0.12, 6);
        const hy = hip + 0.75;
        m.set(skin, 0.06).geo(new THREE.IcosahedronGeometry(0.115, 1), new THREE.Matrix4().setPosition(0, hy, fwd * 1.2));
        m.set(hair[n], 0.02, 0.08).geo(
          new THREE.IcosahedronGeometry(n % 2 ? 0.15 : 0.13, 1),
          new THREE.Matrix4().compose(V3(0, hy + 0.045, fwd * 1.2 + 0.035), new THREE.Quaternion(), V3(1, n % 2 ? 1.05 : 0.8, 1)),
        );
        if (caps?.[n])
          m.set(caps[n], 0.12)
            .cyl(0, hy + 0.08, fwd * 1.2, 0.13, 0.11, 0.09, 8)
            .box(0, hy + 0.09, fwd * 1.2 - 0.15, 0.17, 0.025, 0.12);
        return m;
      });
    this.crowd = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.pools = new THREE.Mesh(new THREE.BufferGeometry(), glow);
    this.pools.renderOrder = 10;
    this.group.add(this.crowd, this.pools);
  }
  /** Stand the people and the lamp pools where tonight's cars are: one mesh each, rebuilt once a visit */
  furnish(r) {
    const crowd = new Mesher(),
      pools = new Mesher(),
      at = V3(0, 0, 0),
      turn = new THREE.Quaternion(),
      size = V3(1, 1, 1),
      M = new THREE.Matrix4(),
      Y = V3(0, 1, 0),
      place = (pos, ry, k = 1) => M.compose(pos, turn.setFromAxisAngle(Y, ry), size.setScalar(k));
    const put = (pose, u, v, lookU, lookV) => {
      const t = this.folk[pose][(r() * 5) | 0];
      this.world(u, 0, v, at);
      join(crowd, t, place(at, this.yaw + Math.atan2(lookV - v, lookU - u), 0.93 + r() * 0.1));
    };
    this.list.forEach(x => {
      // what a parked car throws on the ground: lamps ahead, tail lamps behind
      if (x.me) this.world(x.u, 0, x.v, at);
      else at.copy(x.o.group.position);
      pools.at(place(at, this.yaw - Math.atan2(-x.face[1], x.face[0])));
      const quad = (z0, z1, w, color, k) =>
        pools.set(color, k, 0, 1).quad([-w, 0.014, z0], [w, 0.014, z0], [w, 0.014, z1], [-w, 0.014, z1]);
      quad(-1.3, -6.2, 1.9, '#ffe8c0', 0.16);
      quad(3.6, 1.5, 1.5, '#ff2a30', 0.3);
      // the owner beside the car, on the side away from the camera
      const [iu, iv] = x.in,
        px = -iv * x.side,
        pv = iu * x.side,
        by = (side, out) => [x.u + px * side - iu * out, x.v + pv * side - iv * out];
      const [u, v] = by(1.65, (r() - 0.3) * 1.2);
      put(this.place.poses[(r() * 5) | 0], u, v, x.u * 0.3, x.v * 0.3);
      if (!x.me && r() < 0.45) {
        const [bu, bv] = by(1.9 + r() * 0.5, 1.4 + r());
        put(r() < 0.5 ? 'stand' : 'hip', bu, bv, u, v);
      }
    });
    this.place.extras(put, r);
    for (const [o, m] of [
      [this.crowd, crowd],
      [this.pools, pools],
    ]) {
      o.geometry.dispose();
      o.geometry = m.build();
    }
  }
}

/** Add one built-up shape to another, moved by M */
function join(into, part, M) {
  const base = into.p.length / 3,
    v = V3(0, 0, 0),
    n = V3(0, 0, 0),
    N = new THREE.Matrix3().getNormalMatrix(M);
  for (let i = 0; i < part.p.length; i += 3) {
    v.fromArray(part.p, i).applyMatrix4(M);
    n.fromArray(part.n, i).applyMatrix3(N).normalize();
    into.p.push(v.x, v.y, v.z);
    into.n.push(n.x, n.y, n.z);
  }
  for (const k of ['u', 'c', 'f']) for (const x of part[k]) into[k].push(x);
  for (const i of part.i) into.i.push(base + i);
}

// ---------------------------------------------------------------- the screens
/** kit is menu.js's own helpers */
export function meetScreens(kit) {
  const { h, button, badge, statBars, act, sound, say, pop, career, carName } = kit;
  const meet = () => {
    const m = act('meet');
    m.ui = kit;
    return m;
  };
  const record = id => {
    const { won, lost } = career.record(id);
    return won || lost ? `You ${won}, ${RIVALS[id].name.split(' ')[0]} ${lost}` : null;
  };
  const model = (car, parts, r = ratingFor(car, parts)) => {
    return h('p', { class: 'meet-model' }, h('span', { text: carName(car) }), badge(r));
  };
  const step = d => {
    sound('move');
    meet().step(d);
    kit.render();
    say(document.querySelector('.cm-meet h2')?.textContent || '');
  };
  const arrows = () => [
    button('‹', () => step(-1), { 'data-k': 'prev', class: 'meet-arrow', 'aria-label': 'Previous car' }),
    button('›', () => step(1), { 'data-k': 'next', class: 'meet-arrow', 'aria-label': 'Next car' }),
  ];
  const card = (label, kids) => h('section', { class: 'cm-panel cm-meet', role: 'dialog', 'aria-label': label }, kids);
  const look = () => {
    meet().drag0();
    kit.go('meetlook');
  };

  function screen() {
    const m = meet(),
      x = m.now,
      n = m.list.length;
    m.looking = false;
    const [prev, next] = arrows(),
      leave = button('Leave', () => kit.back(), { 'data-k': 'back', class: 'cm-back' });
    const head = (title, jp, sub) =>
      h(
        'header',
        {},
        h('div', {}, h('h2', {}, title, jp ? h('small', { lang: 'ja', text: jp }) : null), sub ? h('small', { text: sub }) : null),
        h('span', { class: 'meet-count', text: m.i ? `${m.i} of ${n}` : '' }),
        leave,
      );
    const place = m.place;
    if (!x)
      return card(place.name, [
        head(place.name, place.jp, `${m.clock()} · ${place.sub(n - 1)}`),
        h('p', { class: 'meet-line', text: place.blurb }),
        h(
          'footer',
          {},
          prev,
          button('Walk round', () => step(1), { class: 'cm-primary', 'data-k': 'walk', 'data-first': true }),
          next,
        ),
      ]);
    if (x.me) {
      const w = m.work(),
        can = m.canShow();
      return card('Your car', [
        head('Your car', 'あなたの車'),
        model(x.car, x.parts),
        h('p', {
          class: 'meet-line',
          text: m.said || (can ? place.hint(w) : `You have shown it tonight. Drive ${NIGHT_KM} km and it is another night.`),
        }),
        h(
          'footer',
          {},
          prev,
          button(
            can ? `Show yours: +${w.fans} fans` : 'Shown tonight',
            () => {
              const got = m.show();
              if (!got) return;
              sound('buy');
              m.said = `${got.who}: “${got.text}”`;
              pop(`+${got.fans} fans`, 'good');
              say(m.said);
              kit.render();
            },
            { class: 'cm-primary', 'data-k': 'show', 'aria-disabled': can ? null : 'true', why: `Drive ${NIGHT_KM} km first` },
          ),
          button('Look closer', look, { 'data-k': 'look' }),
          next,
        ),
      ]);
    }
    const offers = x.id ? m.offers.filter(o => o.when(x.id)) : [];
    return card(x.name, [
      head(x.name, x.jp, [x.crew, x.id ? record(x.id) : null].filter(Boolean).join(' · ')),
      model(x.car, x.parts, x.id ? career.rivalRating(x.id) : ratingFor(x.car, x.parts)),
      h('blockquote', { class: 'meet-line', text: `“${m.line(x)}”` }),
      h(
        'footer',
        {},
        prev,
        offers.map((o, i) =>
          button(
            typeof o.label === 'function' ? o.label(x.id) : o.label,
            () => {
              sound('ok');
              o.go(x.id);
            },
            { class: i ? '' : 'cm-primary', 'data-k': 'offer-' + o.id },
          ),
        ),
        button('Look closer', look, { 'data-k': 'look', class: offers.length ? '' : 'cm-primary' }),
        next,
      ),
    ]);
  }
  function close() {
    const m = meet(),
      x = m.now;
    m.looking = true;
    const who = x.me ? 'Your car' : x.name;
    return card(who, [
      h(
        'header',
        {},
        h('div', {}, h('h2', {}, who), h('small', { text: carName(x.car) })),
        button('Back', () => kit.back(), { 'data-k': 'back', class: 'cm-back', 'data-first': true }),
      ),
      statBars(barsFor(x.car, x.parts)),
      h('p', { class: 'cm-note', text: 'Drag or use the arrows to walk round it. Pinch or scroll to step closer.' }),
    ]);
  }
  /** Arrows and the d-pad. True when it has been dealt with. */
  function nav(dx, dy) {
    if (kit.top() === 'meetlook') {
      const d = act('drag');
      d.x += dx * 0.3;
      d.y = clamp(d.y - dy * 0.12, -0.3, 1);
      d.t = 2.2;
      return true;
    }
    if (dx) step(dx);
    else kit.cycle(dy);
    return true;
  }
  return { screen, close, nav };
}
