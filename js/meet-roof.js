// The second car meet: the roof of Hoshimi Parking, where Shin and the drifters are. The place as data for js/meet.js:
// where it is, who comes, what they say, what they like about a car, and how the roof is dressed for the night.
// Deck space here: v metres up the road towards the far end and its neon sign, u metres to the right of the middle.
import { THREE, Mesher, V3, rng } from './kit.js';
import * as history from './history.js';
import { PART_IDS, rivalsFor } from './career.js';

const WIND = 0.9, // which way the loose things go: towards +u
  LOUD = [1, 2, 3, 5, 6, 8, 9], // paints a drifter looks up for
  SODIUM = '#ffac52',
  PINK = '#ff4fa0',
  TEAL = '#38e8d0',
  VIOLET = '#9a6cff';

// hello: they do not know you yet; beaten: you have beaten them; lost: they have beaten you; same: you drive their model
const talk = (hello, beaten, lost, same) => ({ hello, beaten, lost, same });
const TALK = {
  shin: talk(
    'Two rules up here. Nobody sweeps alone, and if my pager goes, I go.',
    'I watched your hands on the way down. Very quiet. Yoshi.',
    'You were late with the wheel on the third floor. That we can fix.',
    'A Raiden on this roof. Mind the wall on floor two. It remembers mine.',
  ),
  nao: talk(
    'I learned this ramp with forty roses in the back. Thirty-eight made it.',
    'Fine, fine. You get the good bucket to sit on.',
    'Your line was lovely. Then came the pillar, and it was less lovely.',
    'Another Tsubame. Yoroshiku. Mine sulks until the oil is warm.',
  ),
  kaoru: talk(
    'First night up here? Sit by the heater. That one is on the house.',
    'You poured that corner without spilling. I am impressed, and a bit cross.',
    'Too much angle, not enough patience. Same recipe next week?',
    'Two Kageros and one kettle. Ii ne.',
  ),
  jun: talk(
    'I brought the pink tubes. Shin says too bright. Shin is wrong.',
    'Okay, you shine. Sideways, too. Annoying.',
    'You saw my tail lamps the whole way down, ne? You are welcome.',
    'Same shell as mine. Yours needs underglow. I know a guy. It is me.',
  ),
  riku: talk(
    'Shin says wear gloves. These are washing-up gloves.',
    'Maji? I practised on the ramp all week. Well. Two nights.',
    'Yatta! Sorry. I mean, good run. Yatta.',
    'Same car! Mine squeaks on the second floor. Does yours squeak?',
  ),
  emi: talk(
    'The spiral has a radius of twenty-four metres. I checked twice, for fun.',
    'You ignored my geometry and it worked. I need to sit down.',
    'You fought the curve. Let the building do half the work.',
    'A Suisei. Long nose. Watch it at the last pillar.',
  ),
};
const REGULARS = [
  {
    name: 'Hina Sorano',
    jp: '空野ひな',
    crew: 'Holds the broom',
    car: 'momo',
    look: { paint: 6, wheels: 2, wing: 1, glow: 2 },
    lines: [
      'If I do not sweep, the day staff find it. Then no more roof.',
      'Yoisho. That is forty grams of somebody else’s rear tyre.',
      'Shin thinks sweeping is punishment. I get first pick of the floor.',
    ],
  },
  {
    name: 'Kenta Mori',
    jp: '森健太',
    crew: 'Keeper of the radio cassette',
    car: 'tsubame',
    look: { paint: 5, wheels: 1, wing: 2, glow: 3 },
    lines: [
      'Side B, track four. Everybody slides better on track four.',
      'I spend more on batteries than on petrol. Worth it.',
      'Shin asked for jazz once. I am still recovering.',
    ],
  },
  {
    name: 'Rio Kanzaki',
    jp: '神崎理央',
    crew: 'Buys used tyres',
    car: 'suisei',
    look: { paint: 3, wheels: 2, wing: 2, glow: 1 },
    lines: [
      'Four used tyres, three thousand yen. Mada ikeru, plenty left.',
      'Listen. Tick, tick. That is a warm engine saying goodnight.',
      'I can tell the pressure by kicking it. Nobody believes me. I am right.',
    ],
  },
  {
    name: 'Daichi and Sota',
    jp: '大地と颯太',
    crew: 'Second-year students',
    car: 'kagero',
    look: { paint: 1, wheels: 1, wing: 2, glow: 4 },
    lines: [
      'We share one car and two opinions. His is wrong.',
      'If anyone asks, we are studying. Civil engineering. Ramps.',
      'We came up for the view. We stayed because the stairs are locked.',
    ],
  },
  {
    name: 'Mr. Okabe',
    jp: '岡部',
    crew: 'Night watchman',
    car: 'royale',
    look: { paint: 7, wheels: 0, wing: 0, glow: 0 },
    lines: [
      'My rounds are at one and at three. In between I see nothing at all.',
      'The barley tea is hot. The roof is not yours. Drink, and behave.',
      'Thirty years in this building. Never so loud, never so well swept.',
    ],
  },
];
const RARE = {
  name: 'Madoka Aso',
  jp: '麻生円',
  crew: 'Drew the first circle',
  car: 'gekko',
  look: { paint: 5, wheels: 2, wing: 1, glow: 5 },
  rare: true,
  lines: [
    'That old ring by the ramp head is mine. Nobody is allowed to sweep it.',
    'The big sign was dark when we started. We drove by the moon.',
    'Let it slide, then let it be. That is the whole lesson. Otsukare.',
  ],
};
const DRIFTERS = ['nao', 'kaoru', 'jun', 'riku', 'emi'];

/** What drifters see in a car: rubber worn off, paint that shouts and a story of going sideways. Parts count for less */
function judge(car) {
  const parts = PART_IDS.reduce((n, p) => n + (car?.parts?.[p] || 0), 0),
    looks = ['wheels', 'wing', 'glow'].reduce((n, k) => n + (car?.look?.[k] ? 1 : 0), 0),
    loud = LOUD.includes(car?.look?.paint),
    design = !!car?.design,
    wear = history.wornness(car),
    kinds = new Set(history.entries(car?.tale).map(e => e.kind)),
    slid = kinds.has('s'),
    gutter = kinds.has('y');
  const fans =
    20 + 3 * parts + 10 * looks + (loud ? 30 : 0) + (design ? 30 : 0) + Math.round(50 * wear) + (slid ? 30 : 0) + (gutter ? 10 : 0);
  return { parts, looks, loud, design, wear, slid, gutter, fans };
}
const seen = w =>
  [w.loud && 'loud paint', w.design && 'your own design', w.wear > 0.05 && 'honest wear', (w.slid || w.gutter) && 'slides in its book']
    .filter(Boolean)
    .join(', ');
const PRAISE = ['Nice stance. Now go and scuff it.', 'I can smell the clutch from here. Good smell.', 'Ii ne. Park it by the heater.'];
function praises(w, turn) {
  const all = [
    w.wear > 0.25 && 'Look at those chips. That car has been out. Ii ne.',
    w.loud && 'That colour! You could find it from the street.',
    w.design && 'Did you paint that yourself? Yabai. Do mine.',
    w.slid && 'A long slide in its book. The tyres forgive you.',
    !w.loud && !w.design && w.wear < 0.05 && !w.slid && 'Very clean. Too clean. Come back with rubber on the arches.',
  ].filter(Boolean);
  return all.length ? all[turn % all.length] : null;
}

// ---------------------------------------------------------------- the roof at night
/** An arc of rubber on the floor: one wheel's track, thick in the middle and breaking up at the ends */
function mark(m, r, cu, cv, R, a0, a1, w) {
  const n = Math.ceil((Math.abs(a1 - a0) * R) / 0.7),
    at = (a, k) => [-(cv + Math.sin(a) * k), 0.011 + r() * 0.002, -(cu + Math.cos(a) * k)];
  for (let i = 0; i < n; i++) {
    const t = i / n,
      a = a0 + (a1 - a0) * t,
      b = a0 + (a1 - a0) * ((i + 1.04) / n),
      k = w * (0.35 + 0.65 * Math.sin(Math.PI * t)) * (0.7 + 0.6 * r());
    if (r() < 0.05) continue;
    const q = [at(a, R - k), at(b, R - k), at(b, R + k), at(a, R + k)];
    m.quad(q[0], q[1], q[2], q[3]);
    m.quad(q[3], q[2], q[1], q[0]);
  }
}
function scene({ meet, group, atlas, mat, glow, m, stand, lamp, pool, bays }) {
  const r = rng(2024);
  // years of circles: the two tracks of each
  // (emit: black gives no light, but the snow of winter does not settle on what glows, so they stay as tracks in it)
  m.set('#08070b', 0.5, 0.25);
  for (const [cu, cv, R, a0, a1] of [
    [-2.2, -0.5, 4.2, 0.3, 6.2],
    [2.6, 1.8, 3.6, 2.6, 8.2],
    [0.5, -9.5, 6.5, 0.6, 3.0],
    [-7, -13, 8, -0.2, 1.3],
    [8, -12, 7, 1.7, 3.5],
    [4, 15, 6, 3.3, 5.6],
    [-6, 14, 4.5, 4.0, 7.0],
  ]) {
    mark(m, r, cu, cv, R, a0, a1, 0.14);
    mark(m, r, cu, cv, R + 1.45, a0 + 0.06, a1 - 0.04, 0.12);
  }
  bays('#d8b64a');

  // cones at the clipping points, one knocked over
  const cone = (u, v) => {
    m.set('#20202a').box(-v, 0, -u, 0.36, 0.05, 0.36);
    m.set('#ff6a22', 0.45).cyl(-v, 0.05, -u, 0.15, 0.03, 0.55, 8);
    m.set('#f4f0e8', 0.6).cyl(-v, 0.24, -u, 0.112, 0.085, 0.1, 8);
  };
  cone(-4.6, -7.4);
  cone(5.4, -6.8);
  cone(-9.8, -3.6);
  stand(9.4, -2.4, () => m.set('#ff6a22', 0.45).bar([0, 0.14, 0], [0.55, 0.06, 0.12], 0.16));

  // stacks of spent tyres
  const tyre = (u, y, v, tone = '#14131a') => {
    m.set(tone, 0.02, 0.2).cyl(-v, y, -u, 0.34, 0.34, 0.2, 12);
    m.set('#060509').cyl(-v, y + 0.2, -u, 0.17, 0.17, 0.012, 10);
  };
  for (const [u, v, n] of [
    [-12.2, 9.5, 4],
    [-12.5, 10.3, 2],
    [12.4, 10.6, 5],
    [11.7, 11.3, 3],
    [12.6, -2.5, 2],
  ])
    for (let i = 0; i < n; i++) tyre(u + (r() - 0.5) * 0.08, i * 0.21, v + (r() - 0.5) * 0.08, i % 2 ? '#1c1a22' : '#121118');
  // spare wheels leaning, a jack, a red tool chest and a cool box
  for (const [u, v] of [
    [-12.7, -4.4],
    [-12.5, -3.5],
  ])
    stand(u, v, () => {
      m.set('#111016', 0.02, 0.2).bar([0, 0.33, -0.08], [0, 0.35, 0.14], 0.66, 10);
      m.set('#c9ccd8', 0.12, 0.7).bar([0, 0.335, 0.1], [0, 0.352, 0.17], 0.36, 6);
    });
  stand(-11.4, -2.2, () => {
    m.set('#c22c30', 0.08, 0.5).box(0, 0.08, 0, 0.9, 0.42, 0.42);
    m.set('#e8e4dc', 0.1).box(0, 0.36, 0.22, 0.7, 0.05, 0.02, '').box(0, 0.2, 0.22, 0.7, 0.05, 0.02, '');
  });
  stand(11.9, -4.6, () => {
    m.set('#2f62b8', 0.1, 0.4).box(0, 0, 0, 0.7, 0.4, 0.44);
    m.set('#e8e4dc', 0.1).box(0, 0.4, 0, 0.74, 0.09, 0.48);
    m.set('#e8423c', 0.7).cyl(-0.18, 0.49, 0, 0.036, 0.036, 0.12, 6).cyl(0.05, 0.49, 0.05, 0.036, 0.036, 0.12, 6);
  });

  // the radio cassette on a crate: the biggest thing anybody carried up the stairs
  const boom = { u: -2.7, v: 2.4 };
  const cones = new Mesher();
  const look = [0, -14]; // turned to whoever comes up the ramp
  const face = Math.atan2(boom.v - look[1], boom.u - look[0]);
  stand(
    boom.u,
    boom.v,
    () => {
      m.set('#9a7040', 0.06).box(0, 0, 0, 1.5, 0.5, 0.6);
      m.set('#3a2a1c').box(0, 0.12, 0.31, 1.3, 0.09, 0.02, '').box(0, 0.3, 0.31, 1.3, 0.09, 0.02, '');
      m.set('#b8bcc8', 0.06, 0.6).box(0, 0.5, 0, 1.4, 0.62, 0.34);
      m.set('#23242e').box(0, 0.56, 0.18, 1.3, 0.5, 0.02, '');
      for (const x of [-0.43, 0.43]) m.set('#c9ccd8', 0.2, 0.7).bar([x, 0.79, 0.16], [x, 0.79, 0.2], 0.46, 12);
      m.set('#ff9a4a', 1.5).box(0, 0.93, 0.2, 0.26, 0.07, 0.01, '');
      m.set('#10121a').box(0, 0.65, 0.2, 0.26, 0.2, 0.01, '');
      for (let i = 0; i < 6; i++) m.set(i < 4 ? '#5aff9a' : PINK, 2).box(-0.1 + i * 0.04, 1.03, 0.2, 0.025, 0.04, 0.01, '');
      m.set('#c9ccd8', 0.1, 0.7).bar([-0.62, 1.12, 0], [-0.62, 1.26, 0], 0.04).bar([0.62, 1.12, 0], [0.62, 1.26, 0], 0.04);
      m.bar([-0.62, 1.26, 0], [0.62, 1.26, 0], 0.05).bar([0.5, 1.12, -0.1], [1.05, 1.9, -0.2], 0.02);
    },
    ...look,
  );
  for (const x of [-0.43, 0.43]) {
    cones.set('#0c0b12', 0, 0.3).bar([x, 0, 0], [x, 0, 0.02], 0.34, 12);
    cones.set(TEAL, 1.4).bar([x, 0, 0.02], [x, 0, 0.03], 0.09, 8);
  }
  pool(boom.u + 0.3, boom.v - 1.2, 2.6, 2.6, PINK, 0.22);
  lamp(boom.u + 0.2, 1.5, boom.v - 1.2, PINK, 9, 1.3);

  // a kerosene heater, a kettle on it, crates and folding chairs round it
  const stove = { u: 1.6, v: 3.6 };
  stand(stove.u, stove.v, () => {
    m.set('#4a4652', 0.02, 0.5).cyl(0, 0, 0, 0.3, 0.3, 0.14, 10).cyl(0, 0.62, 0, 0.26, 0.2, 0.1, 10);
    m.set('#ff7a30', 3.4).cyl(0, 0.14, 0, 0.21, 0.21, 0.48, 10);
    m.set('#2a2630');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832;
      m.bar([Math.cos(a) * 0.23, 0.14, Math.sin(a) * 0.23], [Math.cos(a) * 0.23, 0.63, Math.sin(a) * 0.23], 0.025);
    }
    m.set('#d8dce6', 0.1, 0.8).cyl(0, 0.72, 0, 0.14, 0.1, 0.17, 10).bar([0.1, 0.8, 0], [0.27, 0.9, 0], 0.04);
  });
  for (const [du, dv, c] of [
    [1.3, 0.6, '#d8423c'],
    [0.9, -1.3, '#2c62b8'],
    [-0.4, 1.5, '#e0a82a'],
  ])
    stand(stove.u + du, stove.v + dv, () => {
      m.set(c, 0.08).box(0, 0, 0, 0.46, 0.44, 0.46);
      m.set('#15131c').box(0, 0.12, 0.232, 0.3, 0.16, 0.01, '');
    });
  pool(stove.u, stove.v, 2.8, 2.8, '#ff8a3a', 0.3);
  lamp(stove.u - 0.2, 1.1, stove.v, '#ff8a3a', 9, 1.7);

  // work lamps on tripods, one of each colour
  for (const [u, v, color] of [
    [-11.6, -7.4, TEAL],
    [11.8, -8.2, VIOLET],
  ]) {
    stand(u, v, () => {
      m.set('#3a3844', 0, 0.3);
      for (const [x, z] of [
        [-0.45, -0.3],
        [0.45, -0.3],
        [0, 0.5],
      ])
        m.bar([x, 0, z], [0, 1.3, 0], 0.05);
      m.bar([0, 1.3, 0], [0, 2.5, 0], 0.06);
      m.set('#22212c').box(0, 2.45, 0, 0.72, 0.42, 0.18);
      m.set(color, 4).box(0, 2.51, 0.1, 0.6, 0.3, 0.02, '');
    });
    const d = Math.hypot(u, v);
    pool(u - (u / d) * 3, v - (v / d) * 3, 3.6, 3.6, color, 0.26);
    lamp(u - (u / d) * 1.4, 2.4, v - (v / d) * 1.4, color, 14, 1.5);
  }

  // the roof's own lamp posts, lit for the night
  for (const [u, v] of [
    [11.7, -13],
    [-11.7, 5],
    [11.7, 19],
  ]) {
    pool(u - Math.sign(u) * 2.4, v, 4, 4, SODIUM, 0.14);
    lamp(u - Math.sign(u) * 1.6, 5.6, v, SODIUM, 20, 1.9, 0.55);
  }

  // strings of coloured bulbs from pole to pole over the far end and down the sides
  const poles = [
      [-12.4, -1],
      [-12.4, 13],
      [-4, 17.5],
      [5, 17.5],
      [12.4, 13.5],
      [12.4, 0.5],
    ],
    bulbs = [PINK, '#ffd24a', TEAL, '#ff6a3a', VIOLET];
  for (const [u, v] of poles) m.set('#4a4652', 0, 0.3).cyl(-v, 0, -u, 0.07, 0.05, 3.9, 6);
  let n = 0;
  for (let i = 1; i < poles.length; i++) {
    const [u0, v0] = poles[i - 1],
      [u1, v1] = poles[i],
      len = Math.hypot(u1 - u0, v1 - v0),
      parts = Math.round(len / 0.85),
      at = k => {
        const t = k / parts;
        return [-(v0 + (v1 - v0) * t), 3.85 - Math.sin(Math.PI * t) * len * 0.045, -(u0 + (u1 - u0) * t)];
      };
    for (let k = 0; k < parts; k++) {
      const a = at(k),
        b = at(k + 1);
      m.set('#181620').bar(a, b, 0.025, 3);
      m.set(bulbs[n++ % bulbs.length], 3.6).box(a[0], a[1] - 0.17, a[2], 0.11, 0.15, 0.11, '');
    }
  }
  lamp(0, 3.6, 15.5, '#ffb0d0', 13, 0.9);
  // two more lamps' worth of light on the faces of the cars
  lamp(0, 4.8, 0, '#ffb878', 15, 0.8, 0.7);
  lamp(-6, 3.4, -6, '#6a80ff', 13, 0.8);
  lamp(7, 3.4, -5, '#ff5a94', 13, 0.65);

  // the club's banner: a painted bed sheet between two scaffold poles, flapping
  const paint = atlas.draw(256, 72, c => {
    c.fillStyle = '#e8e2d4';
    c.fillRect(0, 0, 256, 72);
    c.fillStyle = '#c8303a';
    c.fillRect(0, 4, 256, 3);
    c.fillRect(0, 65, 256, 3);
    const k = atlas.constructor;
    k.text(c, '屋上会', 14, 12, '#16141e', 34);
    k.text(c, 'ROOF NIGHT', 130, 18, '#c8303a', 17);
    k.text(c, 'SWEEP UP AFTER', 130, 44, '#20488a', 11);
  });
  const [u0, v0, u1, v1] = paint.uv,
    sheet = new Mesher(),
    W = 5.6,
    H = 1.6,
    N = 10;
  for (let i = 0; i < N; i++) {
    const x0 = -W / 2 + (i * W) / N,
      x1 = x0 + W / N,
      uv = [u0 + ((u1 - u0) * i) / N, v0, u0 + ((u1 - u0) * (i + 1)) / N, v1];
    sheet.set('#ffffff', 0.24, 0, 1).quad([x0, -H / 2, 0], [x1, -H / 2, 0], [x1, H / 2, 0], [x0, H / 2, 0], uv);
    sheet.quad([x1, -H / 2, 0], [x0, -H / 2, 0], [x0, H / 2, 0], [x1, H / 2, 0], [uv[2], uv[1], uv[0], uv[3]]);
  }
  const banner = { u: -7.4, v: 14.6, y: 2.35 };
  for (const du of [-2.95, 2.95]) m.set('#8a8496', 0.04, 0.5).cyl(-banner.v, 0, -(banner.u + du), 0.06, 0.06, 3.2, 6);

  // a wind sock on its pole: orange and white
  const sockAt = { u: 9.6, v: 15.4 };
  m.set('#8a8496', 0.04, 0.5).cyl(-sockAt.v, 0, -sockAt.u, 0.07, 0.05, 4.4, 6);
  const sock = new Mesher();
  for (let i = 0; i < 5; i++)
    sock
      .set(i % 2 ? '#f4f0e8' : '#ff6a22', 0.55)
      .bar([i * 0.34, -i * i * 0.012, 0], [(i + 1) * 0.34, -(i + 1) * (i + 1) * 0.012, 0], 0.42 - i * 0.055, 8);

  // bits the wind takes across the floor: a paper cup, receipts, a flyer. In three lots, each blown its own way
  const litter = [];
  for (let i = 0; i < 3; i++) {
    const bit = new Mesher();
    for (let k = 0; k < 3; k++) {
      const x = r() * 4 - 2,
        z = r() * 4 - 2,
        w = 0.07 + r() * 0.08;
      if (!i && !k) bit.set('#f0ece0', 0.25).bar([x - 0.07, 0.05, z], [x + 0.07, 0.05, z], 0.09, 8);
      else
        bit
          .set(['#e8e4da', '#f0c84a', '#e86a8a'][(i + k) % 3], 0.3)
          .quad([x - w, 0.03, z + w * 0.7], [x + w, 0.03, z + w * 0.7], [x + w, 0.05, z - w * 0.7], [x - w, 0.04, z - w * 0.7]);
    }
    litter.push({ o: bit.mesh(mat), v: -9 + i * 8, u: -10 + r() * 20, speed: 0.6 + r() * 1.1, phase: r() * 6 });
  }

  const M = meet.M,
    yaw = Math.atan2(M.elements[8], M.elements[0]),
    put = (o, u, y, v, turn = 0) => {
      o.position.set(-v, y, -u).applyMatrix4(M);
      o.rotation.set(0, yaw + turn, 0, 'YXZ');
    };
  const speakers = cones.mesh(mat),
    flag = sheet.mesh(mat),
    windsock = sock.mesh(mat);
  // the speakers look the same way as the set does
  put(speakers, boom.u - Math.cos(face) * 0.215, 0.79, boom.v - Math.sin(face) * 0.215, face);
  put(flag, banner.u, banner.y, banner.v, Math.PI / 2);
  flag.geometry.computeBoundingSphere();
  flag.geometry.boundingSphere.radius += 0.5;
  put(windsock, sockAt.u, 4.3, sockAt.v);
  group.add(speakers, flag, windsock, ...litter.map(x => x.o));
  meet.anim = {
    put,
    glow,
    speakers,
    flag,
    windsock,
    litter,
    rest: flag.geometry.attributes.position.array.slice(),
    sweeper: null,
    steam: null,
    t: 0,
    tick: 0.6,
    gust: 2,
  };
}

/** The girl with the broom: a figure of the crowd with a broom in her hands, and the little heap she is making */
function sweeper(meet) {
  const part = meet.folk.sweep[1],
    m = new Mesher();
  for (const k of ['p', 'n', 'u', 'c', 'f', 'i']) for (const x of part[k]) m[k].push(x);
  m.set('#b08a50', 0.1).bar([0.04, 1.15, -0.34], [0.02, 0.09, -0.95], 0.035);
  m.set('#d8a830', 0.2).box(0.02, 0.02, -1.0, 0.5, 0.11, 0.14);
  m.set('#09080c');
  const r = rng(7);
  for (let i = 0; i < 40; i++) m.box((r() - 0.5) * 0.8, 0.005, -1.15 - r() * 0.55, 0.05 + r() * 0.07, 0.02 + r() * 0.04, 0.05);
  const o = m.mesh(meet.mat);
  meet.group.add(o);
  return o;
}
/** Heat still coming off a bonnet: faint wisps that rise and drift with the wind. One mesh, its corners moved */
const WISPS = 6;
function steam(meet) {
  const g = new Mesher().set('#8890a8', 0.3, 0, 1);
  for (let i = 0; i < WISPS; i++) g.quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]);
  const o = g.mesh(meet.anim.glow);
  o.renderOrder = 11;
  o.frustumCulled = false;
  meet.group.add(o);
  return o;
}
/** Where the wisps are now: they start over the bonnet of one car, rise, spread and lean with the wind */
function rise(meet, o, car, t) {
  const p = o.geometry.attributes.position,
    at = V3(0, 0, 0);
  for (let i = 0; i < WISPS; i++) {
    const k = (t * 0.32 + i / WISPS) % 1,
      s = Math.sin(Math.PI * k) * (0.5 + k) * 0.09,
      u = car.u + car.face[0] * 1.3 + k * k * WIND * 0.9 + Math.sin(i * 2.6) * 0.3,
      v = car.v + car.face[1] * 1.3;
    for (let c = 0; c < 4; c++) {
      // turned a different way each, so one of them is always seen
      const x = (c === 1 || c === 2 ? s : -s) * Math.cos(i),
        z = (c === 1 || c === 2 ? s : -s) * Math.sin(i);
      meet.world(u + x, 0.95 + k * 1.1 + (c > 1 ? s : -s), v + z, at);
      p.setXYZ(i * 4 + c, at.x, at.y, at.z);
    }
  }
  p.needsUpdate = true;
}
/** Every frame while you are there: what the wind moves, and what cools and ticks */
function live(meet, dt) {
  const a = meet.anim,
    P = meet.C.E.P;
  a.t += dt;
  const t = a.t,
    wind = 0.7 + 0.3 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 2);
  a.sweeper ||= sweeper(meet);
  // to and fro along the floor, the broom going as she goes
  const walk = Math.sin(t * 0.21),
    stroke = Math.sin(t * 3.4);
  a.put(a.sweeper, -3.4 + walk * 1.3, 0, -3.6 + walk * 0.6 + stroke * 0.05, -Math.PI / 2 + stroke * 0.3);
  // the speakers thump
  const beat = Math.max(0, Math.sin(t * Math.PI * 3.6)) ** 6;
  a.speakers.scale.set(1 + beat * 0.07, 1 + beat * 0.07, 1 + beat * 0.6);
  const p = a.flag.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = a.rest[i * 3],
      free = 1 - Math.abs(x) / 2.8; // tied at both ends
    p.array[i * 3 + 2] = a.rest[i * 3 + 2] + Math.sin(t * 5.2 - x * 2.1) * 0.22 * free * wind;
    p.array[i * 3 + 1] = a.rest[i * 3 + 1] - free * 0.16;
  }
  p.needsUpdate = true;
  a.windsock.rotation.z = -0.5 + wind * 0.45 + Math.sin(t * 7) * 0.04;
  a.windsock.rotation.x = Math.sin(t * 2.3) * 0.06;
  for (const x of a.litter) {
    const u = ((((x.u + t * x.speed * WIND + 12) % 24) + 24) % 24) - 12,
      hop = Math.max(0, Math.sin(t * x.speed * 2 + x.phase)) * 0.09 * wind;
    a.put(x.o, u, hop, x.v + Math.sin(t * 0.8 + x.phase) * 0.5, t * x.speed * 2.4);
  }
  // somebody's engine, still warm
  const car = meet.list[1 + (meet.visits % Math.max(1, meet.list.length - 1))];
  if (car && !car.me) {
    a.steam ||= steam(meet);
    rise(meet, a.steam, car, t);
  }
  if ((a.tick -= dt) < 0) {
    a.tick = 0.5 + Math.random() * 2.2;
    P.sfx?.('tick', 0.5 + Math.random() * 0.5);
  }
  if ((a.gust -= dt) < 0) {
    a.gust = 6 + Math.random() * 7;
    P.sfx?.('gust', 0.7 + Math.random() * 0.4);
  }
}

export const ROOF = {
  id: 'meet-roof',
  name: 'Hoshimi Rooftop',
  jp: '星見屋上',
  s: 893, // the middle of it on the roof (the marker is at the near end, js/career.js)
  lat: 2,
  yaw: -Math.PI / 2, // v points on up the road, towards the sign
  shownKey: 'shownRoof',
  blurb: 'Wind, warm rubber and somebody’s cassette. The city hums five floors down.',
  sub: n => `windy · ${n} cars and yours`,
  talk: TALK,
  regulars: REGULARS,
  rare: RARE,
  least: 3, // so many who only come to watch and talk
  // Shin is always here; with him whoever of the others you know, and anyone who holds a car of yours
  rivals(pool, holds, r, shuffle, chapter) {
    // drifters you have met keep coming up here, long after they have left the loop
    for (let n = 1; n <= chapter; n++) rivalsFor(n).forEach(id => DRIFTERS.includes(id) && pool.add(id));
    const here = shuffle(DRIFTERS.filter(id => pool.has(id))).slice(0, 1 + ((r() * 3) | 0));
    return [...new Set(['shin', ...holds, ...here])].slice(0, 5);
  },
  // once, for someone the driver without a name has been watching
  gossip: {
    name: 'Kenta Mori',
    when: career => !!career.state.shadow,
    line: 'Some car came up with its lamps off, read your tyre marks and left. Did not even ask for a song.',
  },
  // there is no highway up here: a race for money is run down on the loop
  loop: { di: 2, road: 'bay', s: 1500, lat: -5.4 },
  tandem: { shin: 'tandem4', nao: 'tandem2' },
  judge,
  praise: PRAISE,
  praises,
  hint: w => (seen(w) ? `They will notice ${seen(w)}.` : 'Clean and quiet. Up here they like loud paint, wear and a long slide.'),
  poses: ['stand', 'cross', 'can', 'squat', 'sit'],
  more: ['cross', 'sweep', 'sit'],
  coats: [
    ['#c22c4c', '#1c2038'],
    ['#e0a82a', '#22242c'],
    ['#1e8a86', '#2a2030'],
    ['#e8e2d6', '#26406a'],
    ['#6a3ca0', '#18161f'],
  ],
  hair: ['#14100e', '#a85a28', '#1a1420', '#3a2416', '#14100e'],
  caps: [null, '#1c4a9a', null, '#d8343c', '#e8e4dc'],
  whole(tall, sway, bob) {
    const q = sway * 0.14 + (tall ? 0.42 : -0.1),
      r = tall ? 22 : 16.5;
    return {
      from: [Math.sin(q) * r - (tall ? 1 : 0.6), (tall ? 9.4 : 4.4) + bob * 0.2, 3 - Math.cos(q) * r],
      to: [tall ? -0.6 : 0, tall ? 0.6 : 1.5, tall ? 3.5 : 5],
      fov: tall ? 76 : 55,
    };
  },
  /** Round the heater, by the radio and at the far end, where one can see the sign and the city */
  extras(put, r) {
    put('sit', 2.9, 4.1, 1.6, 3.6);
    put('sit', 2.0, 4.9, 1.6, 3.6);
    put(r() < 0.5 ? 'can' : 'cross', 0.3, 4.5, 1.6, 3.6);
    put('squat', -3.8, 1.9, -2, -2);
    put('stand', -4.2, 3.6, 0, 0);
    put('can', -2 + r(), 18.6, 0, 40);
    put('cross', -0.8 + r(), 18.8, 0, 0);
    if (r() < 0.7) put('hip', 6.4 + r(), 17.8, 0, 6);
  },
  live,
  build: scene,
  /** The streets under the roof are all but hidden from up here, and they are most of what downtown costs to draw */
  around(meet, on) {
    const low = meet.C.E.worlds()[3]?.low;
    if (low) low.visible = !on;
  },
};
