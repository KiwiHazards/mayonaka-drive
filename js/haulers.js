// The night's working traffic, in the campaign only: a night coach, a flatbed with timber, a dekotora with steady lamps, a florist's
// kei van and a delivery scooter with its rider. Built from the same shells, lamps and glow as the traffic in cars.js, which lends its
// tools as K. Who drives where: js/mix.js. Sizes: HULL in js/crash.js.
import { THREE, lin, rng } from './kit.js';

const PI = Math.PI,
  STEEL = [[0.5, 0.5, 0.54], 0, 0.6],
  GREEN = [0.1, 1, 0.42];

/** The kinds, in the order of js/mix.js: {name, length, width, kmh, make()} like those of createTraffic */
export function haulers(K) {
  const { kind, Shell, Mesher, Atlas, atlas, A, carGlow, pool, pad, blob, limb, panel, both, span, lathe, patch, corners, stopLamp } = K,
    { LAMP, CHROME, WHITE, AMBER, RUB, RED, INDICATOR, HI, pane } = K,
    R = (g, x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    },
    disc = (g, x, y, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    },
    down = (g, w, h, stops) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      stops.forEach(s => q.addColorStop(...s));
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    },
    text = (s, x, y, c, size = 16) => [s, x, y, c, size],
    tile = (w, h, bg, ...words) =>
      atlas.draw(w, h, g => {
        R(g, 0, 0, w, h, bg);
        for (const t of words) Atlas.text(g, ...t);
      }),
    plate = (a, b, n, bg, fg) =>
      atlas.draw(50, 25, g => {
        R(g, 0, 0, 50, 25, bg);
        Atlas.text(g, a, 12, 0, fg, 8);
        Atlas.text(g, b, 1, 12, fg, 8);
        Atlas.text(g, n, 9, 8, fg, 16);
      }),
    chrome = m => m.set(CHROME, 0, 0.95, 14),
    /** A row of small lamps that simply burn */
    row = (m, a, b, n, cols, s = 0.085, k = 4.4, skip = '') => {
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) : 0.5;
        m.set(cols[i % cols.length], k, 0, 0);
        m.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s / 2, a[2] + (b[2] - a[2]) * t, s, s, s, skip);
      }
    },
    /** A round lamp on the tail: rim, glass */
    round = (m, x, y, z, r, col, k, mode) => {
      m.move(x, y, z).push(new THREE.Matrix4().makeRotationY(-PI / 2));
      chrome(m);
      lathe(
        m,
        [
          [r * 1.22, 0],
          [r * 1.22, 0.03],
          [r, 0.034],
        ],
        12,
      );
      m.set(col, k, 0.4, mode);
      lathe(
        m,
        [
          [r, 0.034],
          [0, 0.045],
        ],
        12,
      );
      m.pop().pop();
    },
    /** The same picture on both flanks between two heights, the right way round on each */
    flat = (m, x, z0, z1, y0, y1, uv, right = uv) => {
      m.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], right);
      m.quad([-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0], uv);
    },
    flipU = ([a, b, c, d]) => [c, b, a, d],
    dark = lin('#0b0a10'),
    hub = [CHROME, 0, 0.9, 14];

  // ---------------------------------------------------------------- 1. the night coach
  // evening primroses, which open when it gets dark, under a low moon
  const primrose = (g, x, y, s) => {
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      disc(g, x + dx * s * 0.62, y + dy * s * 0.62, s * 0.8, dy < 0 ? '#ffe98a' : '#f4c94e');
    disc(g, x, y, s * 0.42, '#c98a24');
    R(g, x - 1, y - 1, 2, 2, '#fff6c8');
  };
  const meadow = atlas.draw(260, 40, (g, w, h) => {
      down(g, w, h, [
        [0, '#10173f'],
        [0.7, '#2a2f78'],
        [1, '#4a3f8c'],
      ]);
      const r = rng(19);
      for (let i = 0; i < 70; i++) R(g, r() * w, r() * h * 0.7, 1, 1, r() < 0.3 ? '#ffe9a8' : '#aab4ea');
      disc(g, 214, 17, 15, '#4a4a94');
      disc(g, 214, 17, 12, '#fff0b8');
      disc(g, 208, 14, 11, '#2a2f78');
      g.fillStyle = '#0a0f2a';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) g.lineTo(x, h - 7 - 4 * Math.sin(x / 19) - 3 * Math.sin(x / 7 + 1));
      g.lineTo(w, h);
      g.fill();
      for (let i = 0; i < 17; i++) {
        const x = 150 + i * 6.4 + r() * 5,
          y = 21 + r() * 11;
        R(g, x, y, 1, h, '#3f7a5c');
        primrose(g, x, y, 2.6 + r() * 1.6);
      }
      Atlas.text(g, '月見草号', 12, 3, '#fff2c0', 32);
    }),
    moonTail = atlas.draw(112, 92, (g, w, h) => {
      down(g, w, h, [
        [0, '#0d1336'],
        [0.65, '#2a2f78'],
        [1, '#5a4696'],
      ]);
      const r = rng(5);
      for (let i = 0; i < 40; i++) R(g, r() * w, r() * h * 0.6, 1, 1, r() < 0.3 ? '#ffe9a8' : '#aab4ea');
      disc(g, 78, 30, 25, '#3a3d88');
      disc(g, 78, 30, 21, '#ffedb0');
      for (const [x, y, q] of [
        [72, 24, 4],
        [86, 34, 5],
        [76, 40, 3],
      ])
        disc(g, x, y, q, '#f2d88e');
      for (let i = 0; i < 13; i++) {
        const x = 4 + i * 8.6,
          y = 56 + r() * 22;
        R(g, x, y, 2, h, '#3f7a5c');
        R(g, x - 4, y + 9, 4, 2, '#4f9470');
        primrose(g, x + 1, y, 4.4 + r() * 2);
      }
    }),
    curtain = seed =>
      atlas.draw(44, 30, (g, w, h) => {
        const r = rng(seed * 31 + 2);
        down(g, w, h, [
          [0, '#c98440'],
          [0.25, '#8a4a34'],
          [1, '#4a2430'],
        ]);
        for (let x = 0; x < w; x += 5) {
          R(g, x, 0, 2, h, '#5a2a34');
          R(g, x + 3, 0, 1, h, '#d8924e');
        }
        if (seed % 3 === 0) {
          // one who cannot sleep: the curtain drawn back, a reading lamp, a head against the glass
          R(g, 13, 0, 18, h, '#ffd9a0');
          R(g, 13, 0, 18, 3, '#fff6dc');
          R(g, 13, 19, 18, h, '#6a4a4a');
          disc(g, 24, 14, 5, '#1c1216');
          R(g, 18, 19, 12, h, r() < 0.5 ? '#39405a' : '#6a3442');
        }
        R(g, 0, 0, w, 2, '#2a1a20');
      }),
    drawn = [1, 2, 3, 4, 5].map(curtain),
    bound = tile(104, 18, '#120a05', text('夜行', 4, 1, '#ffd27a'), text('青森', 60, 1, '#ff9a2e')),
    named = tile(72, 20, '#fff4cc', text('月見草号', 4, 2, '#1d2560'));
  const coachS = new Shell({
    ZF: -5.85,
    ZR: 5.85,
    rc: 0.24,
    roll: 0.17,
    lip: 0.17,
    bowF: 0.1,
    bowR: 0.03,
    leanF: 0.055,
    leanR: 0.02,
    sideLean: 0.02,
    underLean: 0.01,
    twoTone: 1.12,
    flare: 0,
    arch: 0.55,
    axles: [-3.55, 2.3, 3.62],
    hub: 0.48,
    sill: 0.34,
    W: () => 1.23,
    Y: () => 3.3,
    C: () => 1.5,
    crown: () => 0.05,
  });
  const coach = kind({
    name: 'Night bus',
    length: 11.9,
    width: 2.5,
    kmh: [60, 72],
    paints: ['#e9e6f2'],
    wheel: [0.48, 0.27, hub, 0.06, 18],
    at: [-3.55, 2.3, 3.62].flatMap(z => [
      [-1.05, z],
      [1.05, z],
    ]),
    lamps(m) {
      corners(m, coachS, true, 1.0, 0.15);
      corners(m, coachS, false, 1.16, 0.16, 0.045);
      stopLamp(m, 3.12, 5.86, 0.9);
    },
    body() {
      const S = coachS,
        m = new Mesher(),
        blue = [lin('#26307a'), 0, 0.8],
        uR = (a, b, n = 2) => span(S.uR(b), S.uR(a), n),
        uF = (a, b, n = 2) => span(S.uF(a), S.uF(b), n);
      S.drawSkin(m, blue, HI, { n: 0.4, rows: (q, cr, t) => [S.twoTone, 1.9, t], ringRows: [0, 0.5, 1, 2] });
      S.drawArches(m, [lin('#161c48'), 0, 0.4], 0.06, 0.85);
      m.set(...HI);
      m.quad([-1.02, 3.32, 5.6], [1.02, 3.32, 5.6], [1.02, 3.32, -5.55], [-1.02, 3.32, -5.55]);
      for (const z of [-2.4, 2.6]) pad(m, 0, 3.39, z, 1.2, 0.13, 1.7, 0.05, 1);
      m.set(dark);
      m.box(0, 0.32, 0, 1.6, 0.1, 11.2, '');
      for (const z of [-3.55, 2.96]) m.box(0, 0.4, z, 1.6, 0.6, z > 0 ? 2.5 : 1.3, '');
      both(sx => {
        const f = sx > 0 ? 'r' : 'l';
        // one dark band of glass, and behind it the curtains of people asleep
        m.set('#0c0d18', 0, 0.9);
        S.band(m, sx, span(S.uz(-5.3), S.uz(5.45), 5), 2.02, 2.94, 0.006, { lid: false });
        for (let i = 0; i < 9; i++) {
          const a = -5.18 + i * 1.18,
            door = sx < 0 && i === 0;
          if (!i && !door) continue; // the driver's own window stays dark
          m.set(WHITE, door ? 0.4 : 0.62, 0.7, 1);
          panel(m, S, f, a, a + 1.08, 2.1, 2.86, 0.012, drawn[(i * 3 + (sx > 0 ? 2 : 0)) % 5], 1);
        }
        // the door, front left, with a lamp on the step
        if (sx < 0) {
          m.set('#0c0d18', 0, 0.9);
          S.band(m, sx, span(S.uz(-5.2), S.uz(-4.28), 1), 0.62, 2.0, 0.016, { lid: false });
          m.set([1, 0.7, 0.36], 0.5);
          S.band(m, sx, span(S.uz(-5.12), S.uz(-4.36), 1), 0.62, 0.86, 0.02, { lid: false });
        }
        m.set(WHITE, 0.42, 0.4, 1);
        panel(m, S, f, sx < 0 ? -4.2 : -5.1, 5.5, 1.1, 1.94, 0.014, meadow, 6);
        // luggage doors
        m.set('#141a44', 0, 0.3);
        for (const z of [-2.75, -1.6, -0.45, 0.7]) S.band(m, sx, span(S.uz(z), S.uz(z + 0.02), 1), 0.42, 1.06, 0.006, { lid: false });
        chrome(m);
        S.band(m, sx, span(S.uz(-2.8), S.uz(1.6), 1), 1.05, 1.08, 0.02);
        for (let i = 0; i < 6; i++) {
          const z = [-4.6, -2.2, -0.9, 0.4, 1.55, 4.7][i],
            p = S.skin(S.uz(z), 0.9, 0.02);
          m.set(i === 5 ? RED : AMBER, 2.6);
          m.box(sx * p[0], 0.88, z, 0.03, 0.05, 0.11, '');
        }
      });
      // the face: a tall screen in two storeys, where it goes in lamps between them
      m.set('#0c0d18', 0, 0.9);
      panel(m, S, 'f', -1.16, 1.16, 1.3, 3.08, 0.008, A.screen, 6);
      m.set(WHITE, 0.55, 0.9, 1);
      panel(m, S, 'f', -1.1, 1.1, 1.36, 2.3, 0.014, A.screen, 6);
      m.set(WHITE, 1.15, 0, 1);
      panel(m, S, 'f', -0.95, 0.95, 2.4, 2.72, 0.016, bound, 3);
      m.set(WHITE, 0.3, 0.5, 1);
      panel(m, S, 'f', -1.08, 1.08, 2.8, 3.04, 0.014, drawn[0], 3);
      chrome(m);
      S.band(m, 1, uF(0, 0.5, 1), 1.02, 1.07, 0.02);
      S.band(m, -1, uF(0, 0.5, 1), 1.02, 1.07, 0.02);
      m.set(WHITE, 0.45, 0.2, 1);
      panel(m, S, 'f', -0.4, 0.4, 1.09, 1.28, 0.02, named, 1);
      // the tail: the moon over the meadow, its name in a lit box
      m.set(WHITE, 0.5, 0.4, 1);
      panel(m, S, 'b', -1.02, 1.02, 1.42, 2.98, 0.012, moonTail, 3);
      m.set(WHITE, 0.75, 0, 1);
      panel(m, S, 'b', -0.5, 0.5, 2.52, 2.8, 0.02, named, 1);
      m.set('#141a44', 0, 0.3);
      for (let i = 0; i < 6; i++) both(sx => S.band(m, sx, uR(0, 0.62, 1), 0.66 + i * 0.075, 0.695 + i * 0.075, 0.012, { lid: false }));
      both(sx => {
        for (const [y, col, e, mode] of [
          [1.24, AMBER, 1.6, 0],
          [1.02, RED, 2.2, 11],
          [0.8, RED, 1.3, 12],
        ]) {
          const p = S.skin(S.uR(0.9), y, 0.0);
          round(m, sx * p[0], y, p[2], 0.085, col, e, mode);
        }
        // three red eyes along the top, so that one sees from far off how tall it is
        m.set(RED, 2.4, 0.5, 11);
        for (const x of [0.62, 0.98]) S.band(m, sx, uR(x, x + 0.13, 1), 3.03, 3.09, 0.022);
        for (const [a, b, e] of [
          [0.56, 0.74, 2],
          [0.78, 0.98, 6],
        ]) {
          chrome(m);
          S.band(m, sx, uF(a - 0.02, b + 0.02, 1), 0.72, 0.95, 0.016);
          m.set(LAMP, e * 0.4, 0.5, 10);
          S.band(m, sx, uF(a, b, 1), 0.74, 0.93, 0.022);
          m.set(LAMP, e, 0.5, 10);
          S.band(m, sx, uF(a + 0.04, b - 0.04, 1), 0.78, 0.89, 0.028, { lid: false });
        }
        m.set([1, 0.72, 0.1], 2.2, 0.4, 10); // fog lamps
        S.band(m, sx, uF(0.6, 0.82, 1), 0.5, 0.58, 0.13, { lid: false });
        m.set([1, 0.5, 0.1], 2.6);
        for (const x of [0.42, 0.95]) m.box(sx * x, 3.35, -5.6, 0.15, 0.05, 0.08, '');
        chrome(m);
        m.bar([sx * 1.18, 2.72, -5.66], [sx * 1.4, 2.5, -5.98], 0.035);
        m.set(RUB, 0, 0.4);
        pad(m, sx * 1.42, 2.24, -5.98, 0.2, 0.46, 0.08, 0.03, 1);
        pane(m, sx * 1.42, 2.24, -5.94, 0.2, 0.46);
        for (const us of [span(5, 3, 5).reverse(), span(0, 2, 6)]) {
          m.set(lin('#c9c6d6'), 0, 0.7);
          S.sweep(
            m,
            sx,
            us,
            [
              [0, 0.34],
              [0.1, 0.35],
              [0.12, 0.42],
              [0.11, 0.6],
              [0, 0.63],
            ],
            q => 0.25 + 0.75 * q,
          );
        }
      });
      m.set([1, 0.5, 0.1], 2.6);
      m.box(0, 3.35, -5.62, 0.15, 0.05, 0.08, '');
      m.set(WHITE, 0.6, 0.1, 1);
      const P = plate('青森22', 'あ', '19-85', '#1f6b45', '#f4f6ee');
      m.sign(P, 0, 0.4, 5.985, 0.4);
      m.move(0, 0, -5.985, PI).sign(P, 0, 0.4, 0, 0.4).pop();
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.87,
        y: 0.84,
        zf: -5.95,
        zr: 5.95,
        w: 1.3,
        extra: m => {
          m.set([1, 0.62, 0.3], 0.07, 0);
          for (const s of [-1, 1]) for (const z of [-3, 0.5, 4]) pool(m, s * 2, z, 1.2, 2, 0.024, 12);
        },
      }),
  });

  // ---------------------------------------------------------------- 2. the flatbed, timber on its back
  const ends = atlas.draw(92, 60, (g, w, h) => {
      R(g, 0, 0, w, h, '#1a120c');
      const r = rng(8);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 6; i++) {
          const c = ['#e6c08a', '#d8ae78', '#efd09c', '#cf9f6a'][(r() * 4) | 0],
            x = 1 + i * 15.2,
            y = 1 + j * 11.8;
          R(g, x, y, 14, 10.6, c);
          g.strokeStyle = '#a87444';
          g.lineWidth = 1;
          for (const k of [3, 6, 9]) {
            g.beginPath();
            g.arc(x + 2 + r() * 9, y + 12, k, 3.3, 6.1);
            g.stroke();
          }
          if (r() < 0.25) R(g, x + 4, y + 3, 6, 4, '#b8402e'); // the yard's paint mark
        }
    }),
    planks = atlas.draw(180, 40, (g, w, h) => {
      R(g, 0, 0, w, h, '#1a120c');
      const r = rng(3);
      for (let j = 0; j < 5; j++) {
        R(g, 0, j * 8, w, 7, ['#c99a62', '#b98a54', '#d6aa72', '#bf8f58', '#cda068'][j]);
        for (let i = 0; i < 26; i++) R(g, r() * w, j * 8 + 1 + r() * 5, 6 + r() * 16, 1, '#a0713f');
      }
    }),
    yard = tile(118, 18, '#2a4a7a', text('宵風運送', 6, 1, '#f4efe0'), text('東京', 86, 1, '#ffd27a')),
    yardBack = tile(118, 18, '#24406a', text('宵風運送', 4, 1, '#f4efe0'), text('四屯積', 76, 5, '#ffd27a', 12));
  const flatS = new Shell({
    ZF: -4.12,
    ZR: -2.5,
    rc: 0.15,
    roll: 0.11,
    lip: 0.11,
    bowF: 0.05,
    bowR: 0,
    leanF: 0.1,
    leanR: 0,
    sideLean: 0.09,
    underLean: 0.01,
    twoTone: 0.86,
    flare: 0.01,
    arch: 0.52,
    axles: [-3.2],
    hub: 0.45,
    sill: 0.42,
    W: () => 1.06,
    Y: () => 2.42,
    C: () => 1.28,
    crown: () => 0.03,
  });
  const flatbed = kind({
    name: 'Flatbed lorry',
    length: 8.5,
    width: 2.3,
    kmh: [46, 60],
    paints: ['#2f6fb8', '#d8d4c4', '#3f8f6a'],
    wheel: [0.45, 0.28, STEEL, 0.06, 18],
    at: [
      [-0.9, -3.2],
      [0.9, -3.2],
      [-0.9, 2.2],
      [0.9, 2.2],
    ],
    lamps(m) {
      corners(m, flatS, true, 1.0, 0.12);
      m.set(INDICATOR, 5, 0.7, 13);
      for (const s of [-1, 1]) m.box(s * 0.98, 0.66, 4.2, 0.22, 0.17, 0.05, '');
      m.set(RED, 2.8, 0.7, 12);
      for (const s of [-1, 1]) m.box(s * 0.74, 0.66, 4.2, 0.2, 0.17, 0.05, '');
    },
    body() {
      const S = flatS,
        m = new Mesher(),
        uF = (a, b, n = 2) => span(S.uF(a), S.uF(b), n),
        bed = [lin('#2a4a7a'), 0, 0.5],
        z0 = -2.32,
        z1 = 4.12,
        x = 1.13;
      S.drawSkin(m, HI, HI, { n: 0.4, rows: (q, cr, t) => [S.twoTone, 1.5, t], ringRows: [0, 0.5, 1, 2] });
      S.drawArches(m, [[0.4, 0.4, 0.4], 0, 0.4, 7], 0.06, 0.72);
      m.set(...HI);
      m.quad([-0.92, 2.445, -2.58], [0.92, 2.445, -2.58], [0.92, 2.445, -3.86], [-0.92, 2.445, -3.86]);
      // frame, tank, battery box, axle, mudguards
      m.set(dark);
      m.box(0, 0.62, 0.7, 0.9, 0.24, 7, '');
      m.box(0, 0.34, 2.2, 1.5, 0.3, 0.3, '');
      m.box(0, 0.42, -3.2, 1.2, 0.5, 1.2, '');
      m.set('#3a3a42', 0, 0.7);
      m.move(0.82, 0.62, -0.9).push(new THREE.Matrix4().makeRotationX(PI / 2));
      m.cyl(0, -0.6, 0, 0.24, 0.24, 1.2, 12).pop().pop();
      m.box(-0.8, 0.42, -0.9, 0.44, 0.42, 0.9, '');
      m.set('#17161c', 0, 0.3);
      for (const s of [-1, 1]) {
        m.box(s * 0.92, 0.14, 2.86, 0.46, 0.52, 0.03, '');
        m.box(s * 0.92, 0.98, 2.2, 0.46, 0.03, 1.3, '');
        for (const y of [0.52, 0.72]) m.bar([s * 1.06, y, -0.2], [s * 1.06, y, 1.5], 0.05); // the rail that keeps bicycles out
      }
      // the bed: floor, drop sides with their posts and hinges, the frame behind the cab
      m.set(...bed);
      m.box(0, 1.02, (z0 + z1) / 2, x * 2, 0.08, z1 - z0, '');
      for (const s of [-1, 1]) m.box(s * (x - 0.02), 1.1, (z0 + z1) / 2, 0.045, 0.36, z1 - z0, '');
      m.box(0, 1.1, z1 - 0.02, x * 2, 0.36, 0.045, '');
      m.set('#16243c', 0, 0.4);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.box(s * (x + 0.008), 1.04, z0 + 0.12 + i * 1.23, 0.02, 0.44, 0.07, 'd');
      m.set(WHITE, 0.32, 0.3, 1);
      flat(m, x + 0.012, 1.2, 3.4, 1.14, 1.43, yard.uv);
      m.quad([-0.95, 1.13, z1 + 0.012], [0.95, 1.13, z1 + 0.012], [0.95, 1.42, z1 + 0.012], [-0.95, 1.42, z1 + 0.012], yardBack.uv);
      m.set('#8a8d98', 0, 0.7);
      for (const s of [-1, 1]) m.box(s * 1.02, 1.1, z0 + 0.06, 0.09, 1.5, 0.09, '');
      m.box(0, 2.52, z0 + 0.06, 2.12, 0.09, 0.09, '');
      m.box(0, 1.9, z0 + 0.06, 2, 0.05, 0.05, '');
      for (const q of [-0.5, 0, 0.5]) m.box(q, 1.1, z0 + 0.06, 0.04, 1.42, 0.04, '');
      // sawn timber: the ends are what one sees from behind, pale in the lamps
      const tx = 0.98,
        ty0 = 1.14,
        ty1 = 2.14,
        tz0 = -2.05,
        tz1 = 4.42;
      m.set(WHITE, 0.16, 0.15, 1);
      m.quad([-tx, ty0, tz1], [tx, ty0, tz1], [tx, ty1, tz1], [-tx, ty1, tz1], ends.uv);
      flat(m, tx, tz0, tz1, ty0, ty1, planks.uv);
      m.quad([-tx, ty1, tz1], [tx, ty1, tz1], [tx, ty1, tz0], [-tx, ty1, tz0], planks.uv);
      // a second, shorter stack on top, its bearers, the straps
      m.quad(
        [-0.62, 2.2, 3.7],
        [0.62, 2.2, 3.7],
        [0.62, 2.5, 3.7],
        [-0.62, 2.5, 3.7],
        [ends.uv[0], ends.uv[1], ends.uv[2], (ends.uv[1] + ends.uv[3]) / 2],
      );
      flat(m, 0.62, -1.7, 3.7, 2.2, 2.5, planks.uv);
      m.quad([-0.62, 2.5, 3.7], [0.62, 2.5, 3.7], [0.62, 2.5, -1.7], [-0.62, 2.5, -1.7], planks.uv);
      m.set('#6a4a2c');
      for (const z of [-1.3, 1, 3.3]) m.box(0, 2.14, z, 1.7, 0.06, 0.1, '');
      m.set('#d8622a', 0.06, 0.2);
      for (const z of [-0.8, 1.6, 3.1]) {
        for (const s of [-1, 1]) {
          m.bar([s * 1.0, 1.46, z], [s * 0.995, 2.15, z], 0.045);
          m.bar([s * 0.995, 2.15, z], [s * 0.64, 2.52, z], 0.045);
        }
        m.box(0, 2.5, z, 1.3, 0.02, 0.06, '');
      }
      // it stands out over the tail: the red cloth the law asks for, and a lamp with it
      m.set('#d01818', 0.5, 0.1);
      m.quad([0.36, 1.18, 4.44], [0.74, 1.2, 4.45], [0.72, 1.56, 4.435], [0.38, 1.56, 4.435]);
      m.set(RED, 3.2);
      m.box(-0.55, 2.16, 4.4, 0.1, 0.1, 0.06, '');
      // windows
      m.set(RUB, 0, 0.5);
      panel(m, S, 'f', -0.98, 0.98, 1.42, 2.18, 0.006, A.screen, 6);
      m.set(WHITE, 0.42, 0.9, 1);
      panel(m, S, 'f', -0.94, 0.94, 1.46, 2.14, 0.012, A.screen, 6);
      for (const f of ['l', 'r']) {
        m.set(RUB, 0, 0.5);
        panel(m, S, f, -3.86, -2.86, 1.36, 2.12, 0.006, A.flank, 1);
        m.set(WHITE, 0.3, 0.9, 1);
        panel(m, S, f, -3.82, -2.9, 1.4, 2.08, 0.012, A.flank, 1);
      }
      // the face: a black band with four lamps, an amber eye at each end, a deep bumper
      m.set('#101016', 0, 0.6);
      both(sx => S.band(m, sx, uF(0, 0.98, 3), 0.9, 1.2, 0.012));
      chrome(m);
      both(sx => {
        S.band(m, sx, uF(0, 0.5, 1), 1.0, 1.02, 0.018);
        S.band(m, sx, uF(0, 0.5, 1), 1.08, 1.1, 0.018);
        for (const [a, b, e] of [
          [0.54, 0.7, 2],
          [0.74, 0.92, 6],
        ]) {
          m.set(LAMP, e * 0.4, 0.5, 10);
          S.band(m, sx, uF(a, b, 1), 0.94, 1.16, 0.02);
          m.set(LAMP, e, 0.5, 10);
          S.band(m, sx, uF(a + 0.035, b - 0.035, 1), 0.98, 1.12, 0.026, { lid: false });
        }
        chrome(m);
        m.bar([sx * 1.03, 2.1, -3.95], [sx * 1.26, 2.02, -4.16], 0.03);
        m.set(RUB, 0, 0.4);
        m.box(sx * 1.27, 1.56, -4.16, 0.17, 0.44, 0.06, '');
        pane(m, sx * 1.27, 1.78, -4.13, 0.17, 0.44);
      });
      m.set('#d8d4c4', 0, 0.6);
      pad(m, 0, 0.6, -4.2, 2.24, 0.36, 0.2, 0.05, 1);
      m.set([1, 0.72, 0.1], 2.2, 0.4, 10);
      for (const s of [-1, 1]) m.box(s * 0.72, 0.53, -4.31, 0.22, 0.09, 0.02, '');
      // three green lamps on the roof: they told the police of those years how fast a lorry went
      m.set('#1a1a20', 0, 0.4);
      m.box(0, 2.46, -3.72, 1.7, 0.06, 0.1, '');
      m.set(GREEN, 3.6);
      for (const q of [-0.6, 0, 0.6]) pad(m, q, 2.57, -3.74, 0.17, 0.11, 0.1, 0.03, 1);
      m.set([1, 0.5, 0.1], 2.4);
      for (const s of [-1, 1]) m.box(s * 0.92, 2.42, -3.86, 0.1, 0.05, 0.06, '');
      // side markers, the tail bar
      for (const s of [-1, 1]) row(m, [s * 1.12, 0.96, -1.9], [s * 1.12, 0.96, 3.8], 5, [AMBER], 0.07, 2.8);
      m.set('#17161c', 0, 0.4);
      m.box(0, 0.58, 4.14, 2.26, 0.28, 0.08, '');
      for (const s of [-1, 1]) {
        m.set(RED, 1.9, 0.5, 11);
        m.box(s * 0.74, 0.62, 4.185, 0.22, 0.2, 0.02, '');
        m.set(
          AMBER.map(v => v * 0.4),
          0.5,
          0.5,
        );
        m.box(s * 0.98, 0.62, 4.185, 0.24, 0.2, 0.02, '');
        m.set(RED, 1.1, 0.5, 11);
        m.tri([s * 0.5 - 0.09, 0.64, 4.19], [s * 0.5 + 0.09, 0.64, 4.19], [s * 0.5, 0.79, 4.19]);
      }
      m.set(WHITE, 0.6, 0.1, 1);
      const P = plate('足立11', 'か', '40-16', '#1f6b45', '#f4f6ee');
      m.sign(P, 0, 0.62, 4.19, 0.36);
      m.move(0, 0, -4.32, PI).sign(P, 0, 0.5, 0, 0.36).pop();
      return m;
    },
    glow: () => carGlow({ x: 0.8, y: 1.05, zf: -4.2, zr: 4.25, w: 1.25 }),
  });

  // ---------------------------------------------------------------- 3. the king of the night road
  const phoenix = atlas.draw(330, 112, (g, w, h) => {
      down(g, w, h, [
        [0, '#0a0828'],
        [0.5, '#2a0f55'],
        [0.8, '#8a1f5c'],
        [1, '#e0603a'],
      ]);
      const r = rng(12);
      for (let i = 0; i < 90; i++) R(g, r() * w, r() * h * 0.6, 1, 1, r() < 0.4 ? '#ffe9a8' : '#c8b8ff');
      for (const [q, c] of [
        [46, 'rgba(255,226,150,.14)'],
        [40, 'rgba(255,226,150,.28)'],
        [33, '#ffeab0'],
        [29, '#ffd976'],
      ])
        disc(g, 92, 48, q, c);
      // bands of cloud, gold edged
      const cloud = (x, y, n, s) => {
        for (const [d, c] of [
          [1.6, '#ffcf5a'],
          [0, '#3a1a6a'],
        ]) {
          for (let i = 0; i < n; i++) disc(g, x + i * s * 1.5, y - (i % 2) * s * 0.5, s + d, c);
          R(g, x - s - d, y, n * s * 1.5 + s * 0.6 + d * 2, s * 0.7 + d, c);
        }
      };
      cloud(14, 92, 5, 8);
      cloud(250, 26, 4, 7);
      cloud(276, 98, 4, 9);
      // tail feathers: long curls that end in an eye
      const plume = (x1, y1, x2, y2, x3, y3, c, eye) => {
        for (const [lw, col] of [
          [9, '#5a0f2a'],
          [6.5, c],
          [2, '#ffe9a0'],
        ]) {
          g.strokeStyle = col;
          g.lineWidth = lw;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(140, 62);
          g.bezierCurveTo(x1, y1, x2, y2, x3, y3);
          g.stroke();
        }
        disc(g, x3, y3, 9, '#ffcf5a');
        disc(g, x3, y3, 7, eye);
        disc(g, x3, y3, 4, '#0f2a6a');
        disc(g, x3, y3, 1.6, '#fff6d8');
      };
      plume(190, 30, 230, 14, 306, 52, '#ff5a2e', '#2ad0a0');
      plume(180, 60, 240, 50, 288, 76, '#ff8a2e', '#2aa0ff');
      plume(170, 90, 230, 104, 250, 88, '#e8306a', '#2ad0a0');
      plume(180, 20, 200, 2, 236, 12, '#ffb03a', '#2aa0ff');
      // wings: three rows of feathers fanned out
      const wing = (cx, cy, a0, a1, L, n, cols) => {
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < n; i++) {
            const a = a0 + ((a1 - a0) * i) / (n - 1),
              l = L * (1 - k * 0.28);
            g.save();
            g.translate(cx, cy);
            g.rotate(a);
            g.fillStyle = '#5a0f2a';
            g.beginPath();
            g.ellipse(l * 0.55, 0, l * 0.5 + 1, 4.6, 0, 0, 7);
            g.fill();
            g.fillStyle = cols[k];
            g.beginPath();
            g.ellipse(l * 0.55, 0, l * 0.5 - 0.5, 3.2, 0, 0, 7);
            g.fill();
            g.fillStyle = '#ffe9a0';
            g.fillRect(l * 0.2, -0.5, l * 0.75, 1);
            g.restore();
          }
      };
      wing(128, 56, -2.0, -0.75, 58, 9, ['#e8302e', '#ff8a2e', '#ffd05a']);
      wing(120, 62, 1.0, 2.3, 46, 8, ['#c0245a', '#ff6a2e', '#ffd05a']);
      // body, neck, head with its comb
      const E = (x, y, a, b, q, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, y, a, b, q, 0, 7);
        g.fill();
      };
      E(124, 60, 24, 13, -0.12, '#ffcf5a');
      E(122, 58, 21, 10.5, -0.12, '#f0482e');
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) R(g, 108 + i * 6, 53 + j * 4 + (i % 2) * 2, 3, 1, '#ffd98a');
      for (const [lw, c] of [
        [13, '#ffcf5a'],
        [10, '#f0482e'],
        [3, '#ffd98a'],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(104, 58);
        g.bezierCurveTo(78, 60, 84, 34, 62, 32);
        g.stroke();
      }
      disc(g, 58, 31, 8.5, '#ffcf5a');
      disc(g, 58, 31, 7, '#f0482e');
      g.fillStyle = '#ffd23a';
      g.beginPath();
      g.moveTo(52, 27);
      g.lineTo(38, 35);
      g.lineTo(53, 36);
      g.fill();
      disc(g, 56, 29, 2.4, '#fff6d8');
      disc(g, 55.5, 29, 1.2, '#14080c');
      for (const [x, y] of [
        [60, 16],
        [67, 14],
        [73, 19],
      ]) {
        g.strokeStyle = '#ffd23a';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(61, 25);
        g.quadraticCurveTo(x - 4, y + 4, x, y);
        g.stroke();
        disc(g, x, y, 2.4, '#ff7ab0');
      }
      for (let i = 0; i < 46; i++) R(g, r() * w, r() * h, 2, 2, r() < 0.5 ? '#ffc2d2' : '#ffd873');
      g.strokeStyle = '#ffd873';
      g.lineWidth = 3;
      g.strokeRect(1.5, 1.5, w - 3, h - 3);
    }),
    castle = atlas.draw(118, 118, (g, w, h) => {
      down(g, w, h, [
        [0, '#0a0828'],
        [0.55, '#3a1466'],
        [1, '#c8385c'],
      ]);
      const r = rng(7);
      for (let i = 0; i < 40; i++) R(g, r() * w, r() * 50, 1, 1, '#ffe9a8');
      disc(g, 59, 48, 43, 'rgba(255,226,150,.22)');
      disc(g, 59, 48, 38, '#ffe6a0');
      disc(g, 59, 48, 35, '#ffd46a');
      // the castle that never sleeps: every window lit
      const roof = (y, a, b, t) => {
        g.fillStyle = '#12082a';
        g.beginPath();
        g.moveTo(59 - b - 5, y + 2);
        g.quadraticCurveTo(59 - b + 2, y - 1, 59 - a, y - t);
        g.lineTo(59 + a, y - t);
        g.quadraticCurveTo(59 + b - 2, y - 1, 59 + b + 5, y + 2);
        g.lineTo(59 + b, y + 5);
        g.lineTo(59 - b, y + 5);
        g.fill();
        R(g, 59 - b - 4, y + 1, b * 2 + 8, 1, '#ff9a4a');
      };
      const storey = (y, b, d) => {
        R(g, 59 - b, y, b * 2, d, '#2a1450');
        for (let x = 59 - b + 4; x < 59 + b - 5; x += 8) R(g, x, y + 3, 5, d - 5, '#fff0a8');
      };
      storey(34, 14, 13);
      roof(33, 6, 18, 12);
      storey(52, 21, 13);
      roof(51, 15, 26, 8);
      storey(71, 29, 13);
      roof(70, 22, 35, 9);
      R(g, 57, 14, 4, 8, '#ffcf5a');
      R(g, 46, 18, 5, 3, '#ffcf5a');
      R(g, 67, 18, 5, 3, '#ffcf5a');
      g.fillStyle = '#4a3a66';
      g.beginPath();
      g.moveTo(26, 84);
      g.lineTo(92, 84);
      g.lineTo(108, 118);
      g.lineTo(10, 118);
      g.fill();
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 12; i++) R(g, 14 + i * 8 + (j % 2) * 4, 87 + j * 8, 6, 5, (i + j) % 3 ? '#5a4a7a' : '#6a5a8c');
      for (let i = 0; i < 40; i++) R(g, r() * w, 60 + r() * 58, 3, 2, r() < 0.6 ? '#ffb6cc' : '#ff86a8');
      g.strokeStyle = '#ffd873';
      g.lineWidth = 3;
      g.strokeRect(1.5, 1.5, w - 3, h - 3);
    }),
    crown = atlas.draw(150, 38, (g, w, h) => {
      R(g, 0, 0, w, h, '#ffcf5a');
      R(g, 2, 2, w - 4, h - 4, '#8a0f24');
      R(g, 4, 4, w - 8, h - 8, '#fff0c0');
      Atlas.text(g, '不夜城', 27, 2, '#b01028', 32);
      for (const x of [8, 126]) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 2 * PI - PI / 2;
          disc(g, x + 8 + Math.cos(a) * 5, 19 + Math.sin(a) * 5, 4, '#ff6a94');
        }
        disc(g, x + 8, 19, 3, '#ffd23a');
      }
    }),
    after = tile(120, 20, '#1a2a8a', text('お先にどうぞ', 12, 2, '#fff6d0')),
    route = [
      ['横浜', '#8a0f24'],
      ['東京', '#0f3a8a'],
    ].map(([s, bg]) => tile(40, 20, bg, text(s, 4, 2, '#fff2c0')));
  const kingS = new Shell({
    ZF: -4.62,
    ZR: -2.82,
    rc: 0.16,
    roll: 0.1,
    lip: 0.1,
    bowF: 0.05,
    bowR: 0,
    leanF: 0.05,
    leanR: 0,
    sideLean: 0.05,
    underLean: 0.01,
    twoTone: 0.95,
    flare: 0.01,
    arch: 0.56,
    axles: [-3.6],
    hub: 0.48,
    sill: 0.42,
    W: () => 1.14,
    Y: () => 2.62,
    C: () => 1.3,
    crown: () => 0.03,
  });
  const AMB = [1, 0.5, 0.05],
    ROSE = [1, 0.1, 0.3],
    AQUA = [0.06, 0.8, 0.9],
    GOLD = [1, 0.76, 0.24],
    VIOLET = [0.6, 0.14, 1],
    CRIM = [1, 0.06, 0.04];
  const king = kind({
    name: 'Dekotora',
    length: 9.8,
    width: 2.46,
    kmh: [52, 66],
    paints: ['#5a1048', '#0f2f7a'],
    wheel: [0.48, 0.3, hub, 0.06, 18],
    at: [-3.6, 2.35, 3.45].flatMap(z => [
      [-0.96, z],
      [0.96, z],
    ]),
    lamps(m) {
      m.set(INDICATOR, 6, 0.7, 13);
      for (const s of [-1, 1]) {
        m.box(s * 1.1, 0.72, -5.09, 0.26, 0.2, 0.06, '');
        m.box(s * 1.18, 1.06, 4.82, 0.2, 0.46, 0.08, '');
      }
      m.set(RED, 2.8, 0.7, 12);
      for (const s of [-1, 1]) m.box(s * 0.42, 0.37, 4.93, 0.3, 0.09, 0.04, '');
      stopLamp(m, 3.5, 4.84, 0.8);
    },
    body() {
      const S = kingS,
        m = new Mesher(),
        x = 1.2,
        z0 = -2.62,
        z1 = 4.76,
        y0 = 1.04,
        y1 = 3.42;
      S.drawSkin(m, HI, HI, { n: 0.4, rows: (q, cr, t) => [S.twoTone, 1.7, t], ringRows: [0, 0.5, 1, 2] });
      S.drawArches(m, [[0.4, 0.4, 0.4], 0, 0.4, 7], 0.06, 0.75);
      m.set(...HI);
      m.quad([-1, 2.64, -2.9], [1, 2.64, -2.9], [1, 2.64, -4.35], [-1, 2.64, -4.35]);
      m.set(dark);
      m.box(0, 0.45, 0, 0.9, 0.4, 8.6, '');
      m.box(0, 0.5, 2.9, 1.4, 0.4, 2.3, '');
      m.set(RUB, 0, 0.5);
      panel(m, S, 'f', -1.05, 1.05, 1.5, 2.3, 0.006, A.screen, 6);
      m.set(WHITE, 0.6, 0.9, 1);
      panel(m, S, 'f', -1.01, 1.01, 1.54, 2.26, 0.012, A.screen, 6);
      for (const f of ['l', 'r']) {
        m.set(RUB, 0, 0.5);
        panel(m, S, f, -4.32, -3.24, 1.42, 2.28, 0.006, A.flank, 1);
        m.set(WHITE, 0.45, 0.9, 1);
        panel(m, S, f, -4.28, -3.28, 1.46, 2.24, 0.012, A.flank, 1);
      }
      // the box: painted walls in chrome frames
      m.set('#120a28', 0, 0.3);
      m.box(0, y0, (z0 + z1) / 2, x * 2, y1 - y0, z1 - z0, 'd');
      m.set(WHITE, 0.75, 0.25, 1);
      flat(m, x + 0.012, z0 + 0.16, z1 - 0.16, y0 + 0.16, y1 - 0.14, phoenix.uv, flipU(phoenix.uv)); // it flies forward on both sides
      m.quad(
        [-x + 0.12, y0 + 0.44, z1 + 0.012],
        [x - 0.12, y0 + 0.44, z1 + 0.012],
        [x - 0.12, y1 - 0.14, z1 + 0.012],
        [-x + 0.12, y1 - 0.14, z1 + 0.012],
        castle.uv,
      );
      chrome(m);
      for (const s of [-1, 1]) {
        for (const y of [y0 + 0.05, y1 - 0.05]) m.bar([s * x, y, z0], [s * x, y, z1], 0.1);
        for (const z of [z0 + 0.05, z1 - 0.05]) m.bar([s * x, y0, z], [s * x, y1, z], 0.11);
        m.box(s * 0.045, y0 + 0.44, z1 + 0.02, 0.025, 1.8, 0.03, '');
        m.box(s * 0.24, 1.86, z1 + 0.03, 0.04, 0.5, 0.05, '');
        // skirts: ribbed chrome down to the road
        m.box(s * 1.15, 0.42, 0.05, 0.06, 0.52, 3.3, '');
        m.box(s * 1.15, 0.42, 4.42, 0.06, 0.52, 0.72, '');
        for (let i = 0; i < 10; i++) m.box(s * 1.185, 0.47, -1.45 + i * 0.335, 0.02, 0.42, 0.05, 'd');
        m.cyl(s * 0.86, 2.6, -2.98, 0.075, 0.065, 1.1, 8);
        m.cyl(s * 0.66, 2.6, -2.98, 0.075, 0.065, 1.0, 8);
        m.set('#0b0a10', 0, 0.3);
        m.box(s * 0.95, 0.1, 4.08, 0.52, 0.5, 0.03, '');
        chrome(m);
        m.box(s * 0.95, 0.15, 4.1, 0.36, 0.12, 0.012, '');
      }
      m.bar([-x, y0 + 0.05, z1], [x, y0 + 0.05, z1], 0.11);
      m.bar([-x, y1 - 0.05, z1], [x, y1 - 0.05, z1], 0.11);
      m.box(0, 0.5, 4.84, 2.36, 0.4, 0.16, '');
      m.box(0, 0.33, 4.8, 2.1, 0.12, 0.2, '');
      // the prow: three steps of chrome, like the bow of a festival boat
      pad(m, 0, 0.68, -4.86, 2.5, 0.5, 0.44, 0.08, 1);
      pad(m, 0, 0.36, -4.76, 2.3, 0.18, 0.34, 0.05, 1);
      pad(m, 0, 1.0, -4.72, 2.3, 0.14, 0.26, 0.05, 1);
      m.box(0, 1.1, -4.66, 1.8, 0.32, 0.05, '');
      m.set(dark);
      for (let i = 0; i < 5; i++) m.box(0, 1.12 + i * 0.058, -4.69, 1.6, 0.028, 0.02, '');
      for (const s of [-1, 1]) {
        m.set(LAMP, 1.6, 0.5, 10);
        m.box(s * 0.82, 0.58, -5.085, 0.44, 0.22, 0.02, '');
        m.set(LAMP, 6.5, 0.5, 10);
        m.box(s * 0.92, 0.61, -5.1, 0.17, 0.16, 0.02, '');
        m.box(s * 0.7, 0.61, -5.1, 0.13, 0.16, 0.02, '');
        m.set([1, 0.62, 0.08], 3, 0.5, 10);
        m.box(s * 0.42, 0.34, -4.94, 0.24, 0.09, 0.03, '');
      }
      // visor, the deck over the cab, the crown with its name
      chrome(m);
      m.move(0, 2.46, -4.76, 0, 0.42);
      m.box(0, 0, 0, 2.36, 0.05, 0.5, '');
      m.pop();
      m.box(0, 2.66, -3.8, 2.0, 0.09, 1.5, '');
      m.box(0, 2.76, -4.1, 2.1, 0.6, 0.5, '');
      for (const s of [-1, 1]) m.bar([s * 0.95, 2.7, -3.0], [s * 0.95, 3.42, -3.86], 0.05);
      m.set(WHITE, 0.8, 0, 1);
      m.move(0, 0, -4.362, PI).sign(crown, 0, 2.8, 0, 1.96, 0.5).pop();
      for (const s of [-1, 1]) {
        m.set(WHITE, 1, 0, 1);
        m.move(s * 1.062, 0, -4.1, (s * PI) / 2)
          .sign(route[s > 0 ? 0 : 1], 0, 2.82, 0, 0.44, 0.42)
          .pop();
        chrome(m);
        m.bar([s * 1.12, 2.12, -4.4], [s * 1.38, 2.02, -4.68], 0.03);
        m.box(s * 1.38, 1.5, -4.68, 0.17, 0.52, 0.06, '');
        pane(m, s * 1.38, 1.76, -4.65, 0.17, 0.52);
        for (let i = 0; i < 3; i++)
          round(m, s * (0.62 + i * 0.22), 0.72, 4.92, 0.085, i === 2 ? AMBER : RED, i === 2 ? 1.6 : 2, i === 2 ? 0 : 11);
      }
      // what it says to whoever comes up behind
      m.set(WHITE, 1.5, 0, 1);
      m.sign(after, 0, 1.13, z1 + 0.03, 1.86, 0.31);
      m.set(WHITE, 0.6, 0.1, 1);
      const P = plate('横浜11', 'と', '88-88', '#1f6b45', '#f4f6ee');
      m.sign(P, 0, 0.6, 4.925, 0.38);
      m.move(0, 0, -5.095, PI).sign(P, 0, 0.52, 0, 0.38).pop();
      // the lamps: rows that burn without a flicker. One colour a row, so that they read as lines and not as confetti
      const zz = [z0 + 0.12, z1 - 0.12];
      for (const s of [-1, 1]) {
        const o = s * 1.27;
        row(m, [o, y1 + 0.0, zz[0]], [o, y1 + 0.0, zz[1]], 21, [AMB], 0.085, 4.4);
        row(m, [o, y0 + 0.04, zz[0]], [o, y0 + 0.04, zz[1]], 21, [AMB, AMB, ROSE], 0.085, 4.4);
        row(m, [s * 1.215, 0.9, -1.5], [s * 1.215, 0.9, 1.6], 11, [AQUA], 0.08, 4.2);
        row(m, [s * 1.215, 0.46, -1.5], [s * 1.215, 0.46, 1.6], 11, [VIOLET], 0.08, 4.6);
        row(m, [s * 1.2, y0 + 0.22, z1 + 0.06], [s * 1.2, y1 - 0.14, z1 + 0.06], 9, [CRIM, AMB], 0.09, 4.4);
        row(m, [s * 1.2, 1.12, -4.56], [s * 1.17, 2.36, -4.5], 7, [AMB], 0.08, 4);
        row(m, [s * 1.08, 2.8, -4.4], [s * 1.08, 3.34, -4.4], 4, [CRIM], 0.08, 4.4);
      }
      row(m, [-1.1, y1 + 0.05, z1 - 0.02], [1.1, y1 + 0.05, z1 - 0.02], 12, [GOLD], 0.1, 4.6);
      row(m, [-1.05, 0.96, z1 + 0.12], [1.05, 0.96, z1 + 0.12], 11, [AQUA], 0.085, 4.4);
      row(m, [-1.0, 3.42, -4.18], [1.0, 3.42, -4.18], 11, [GOLD], 0.1, 4.8);
      row(m, [-1.1, 2.42, -5.0], [1.1, 2.42, -5.0], 12, [AMB], 0.09, 4.8);
      row(m, [-1.12, 0.97, -5.06], [1.12, 0.97, -5.06], 12, [VIOLET, AQUA], 0.085, 4.6);
      row(m, [-1.05, 0.27, -4.92], [1.05, 0.27, -4.92], 9, [CRIM], 0.08, 4.2);
      // a chevron of gold on the grille
      for (const s of [-1, 1]) row(m, [s * 0.1, 1.14, -4.72], [s * 0.78, 1.4, -4.72], 5, [GOLD], 0.07, 4.4);
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.86,
        y: 0.68,
        zf: -5.08,
        zr: 4.9,
        w: 1.3,
        extra: m => {
          for (const s of [-1, 1]) {
            m.set(VIOLET, 0.24, 0);
            pool(m, s * 1.7, 0, 1.2, 2.2, 0.024, 14);
            m.set(AMB, 0.14, 0);
            pool(m, s * 1.8, 3.4, 1.2, 1.7, 0.024, 12);
            m.set(AQUA, 0.12, 0);
            pool(m, s * 1.9, -3.4, 1.1, 1.5, 0.024, 12);
          }
          m.set(AQUA, 0.13, 0);
          pool(m, 0, 6, 1.8, 1.5, 0.026, 14, 5.2);
        },
      }),
  });

  // ---------------------------------------------------------------- 4. a florist's kei van, on the way to the bars
  const flower = (g, x, y, s, c, core = '#ffe9a0') => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI;
        disc(g, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s * 0.62, c);
      }
      disc(g, x, y, s * 0.4, core);
    },
    buckets = (w, h, seed) =>
      atlas.draw(w, h, g => {
        down(g, w, h, [
          [0, '#fff0cc'],
          [0.4, '#e8b880'],
          [1, '#6a4434'],
        ]);
        const r = rng(seed);
        for (let x = 6; x < w; x += 12) {
          R(g, x - 5, h - 8, 10, 8, '#5a6a78');
          R(g, x - 5, h - 8, 10, 1, '#c8d4dc');
          for (let i = 0; i < 5; i++) {
            const fx = x - 6 + r() * 12,
              fy = h * 0.28 + r() * h * 0.4;
            R(g, fx, fy, 1, h - 9 - fy, '#2f6a44');
            flower(g, fx, fy, 2.6 + r(), ['#ff5a8a', '#fff6f0', '#ffb03a', '#c86aff', '#ff3a4e'][(r() * 5) | 0]);
          }
        }
      }),
    inside = buckets(64, 24, 4),
    behind = buckets(56, 26, 9),
    shop = atlas.draw(106, 26, g => {
      flower(g, 13, 13, 9, '#d8386a', '#ffd23a');
      Atlas.text(g, '宵花堂', 28, 0, '#7a1c3e', 24);
    });
  const florS = new Shell({
    ZF: -1.6,
    ZR: 1.6,
    rc: 0.1,
    roll: 0.05,
    lip: 0.05,
    bowF: 0.03,
    bowR: 0.01,
    leanF: 0.1,
    leanR: 0.02,
    sideLean: 0.055,
    underLean: 0.01,
    twoTone: 0.5,
    flare: 0.008,
    arch: 0.285,
    axles: [-1.02, 1.0],
    hub: 0.26,
    sill: 0.19,
    W: [
      [-1.6, 0.69],
      [0, 0.7],
      [1.6, 0.695],
    ],
    Y: () => 1.93,
    C: () => 1.0,
    crown: () => 0.03,
  });
  const florist = kind({
    name: 'Flower van',
    length: 3.25,
    width: 1.42,
    kmh: [40, 56],
    paints: ['#f0b8c0', '#f3ecd8', '#a8cdbb'],
    wheel: [0.26, 0.145, [[0.75, 0.73, 0.68], 0, 0.6], 0.02],
    at: [
      [-0.62, -1.02],
      [0.62, -1.02],
      [-0.62, 1.0],
      [0.62, 1.0],
    ],
    lamps(m) {
      corners(m, florS, true, 0.86, 0.09);
      corners(m, florS, false, 0.86, 0.12);
      stopLamp(m, 1.79, 1.6);
    },
    body() {
      const S = florS,
        m = new Mesher(),
        uR = (a, b, n = 2) => span(S.uR(b), S.uR(a), n),
        uF = (a, b, n = 2) => span(S.uF(a), S.uF(b), n);
      S.drawSkin(m, HI, HI, { n: 0.42, rows: (q, cr, t) => [S.twoTone, cr - 0.02, cr + 0.02, t], ringRows: [0, 0.5, 1, 2] });
      S.drawArches(m, [[0.4, 0.4, 0.4], 0, 0.4, 7], 0.05, 0.48);
      m.set(...HI);
      patch(
        m,
        (a, b) => {
          const x = a * 0.62,
            z = -1.32 + (1.5 + 1.32) * b;
          return [x, S.top(x, z), z];
        },
        span(-1, 1, 4),
        span(0, 1, 3),
        [0, 1, 0],
      );
      m.set('#08070b');
      m.box(0, 0.18, 0, 0.96, 0.08, 2.9, '');
      for (const z of [-1.02, 1]) m.box(0, 0.2, z, 0.96, 0.4, 0.8, '');
      // flat glass all round: from behind it is a shop window on wheels
      m.set(RUB, 0, 0.5);
      panel(m, S, 'f', -0.63, 0.63, 1.08, 1.76, 0.004, A.vanScreen, 6);
      m.set(WHITE, 0.26, 0.9, 1);
      panel(m, S, 'f', -0.59, 0.59, 1.11, 1.73, 0.009, A.vanScreen, 6);
      m.set(RUB, 0, 0.5);
      panel(m, S, 'b', -0.6, 0.6, 1.08, 1.74, 0.004, A.rear);
      m.set(WHITE, 0.62, 0.7, 1);
      panel(m, S, 'b', -0.56, 0.56, 1.12, 1.7, 0.008, behind);
      m.set(RUB, 0, 0.4);
      S.band(m, 1, uR(0, 0.012, 1), 0.5, 1.74, 0.012, { lid: false });
      S.band(m, -1, uR(0, 0.012, 1), 0.5, 1.74, 0.012, { lid: false });
      for (const f of ['l', 'r']) {
        const sx = f === 'r' ? 1 : -1;
        m.set(RUB, 0, 0.5);
        panel(m, S, f, -1.28, -0.5, 1.08, 1.72, 0.004, A.flank, 1);
        m.set(WHITE, 0.2, 0.9, 1);
        panel(m, S, f, -1.24, -0.54, 1.12, 1.68, 0.008, A.flank, 1);
        m.set(RUB, 0, 0.5);
        panel(m, S, f, -0.4, 1.4, 1.14, 1.72, 0.004, A.flank, 1);
        m.set(WHITE, 0.6, 0.7, 1);
        panel(m, S, f, -0.36, 0.48, 1.18, 1.68, 0.008, inside, 1);
        panel(m, S, f, 0.54, 1.36, 1.18, 1.68, 0.008, behind, 1);
        m.set(WHITE, 0.2, 0.2, 1);
        panel(m, S, f, -0.34, 0.92, 0.64, 1.02, 0.012, shop, 3);
        m.set('#060509');
        for (const z of [-1.32, -0.45, 0.51])
          S.line(
            m,
            sx,
            [
              [z, 0.26],
              [z, 1],
              [z, 1.8],
            ],
            0.013,
          );
        chrome(m);
        S.band(m, sx, span(S.uz(-0.66), S.uz(-0.54), 1), 0.88, 0.91, 0.016);
        S.band(m, sx, span(S.uz(0.36), S.uz(0.48), 1), 0.88, 0.91, 0.016);
        S.band(m, sx, span(S.uz(-0.4), S.uz(1.45), 1), 1.045, 1.065, 0.012);
      }
      both(sx => {
        // tall, narrow lamps behind; round ones in front, like a surprised face
        m.set(RED, 1.1, 0.6, 11);
        S.band(m, sx, uR(0.5, 0.64), 0.6, 0.85, 0.014);
        m.set([1, 0.1, 0.05], 2.2, 0.6, 11);
        S.band(m, sx, uR(0.525, 0.615, 1), 0.64, 0.8, 0.02);
        const e = S.skin(S.uF(0.48), 0.74, 0.0);
        m.move(sx * e[0], 0.74, e[2], PI).push(new THREE.Matrix4().makeRotationY(-PI / 2));
        chrome(m);
        lathe(
          m,
          [
            [0.125, 0],
            [0.125, 0.035],
            [0.1, 0.03],
          ],
          16,
        );
        m.set(LAMP, 1.6, 0.5, 10);
        lathe(
          m,
          [
            [0.1, 0.03],
            [0.055, 0.045],
          ],
          16,
        );
        m.set(LAMP, 6.5, 0.5, 10);
        lathe(
          m,
          [
            [0.055, 0.045],
            [0, 0.05],
          ],
          16,
        );
        m.pop().pop();
        m.set('#d8d2c4', 0, 0.5);
        for (const us of [span(5, 3, 4).reverse(), span(0, 2, 5)])
          S.sweep(
            m,
            sx,
            us,
            [
              [0, 0.3],
              [0.05, 0.31],
              [0.065, 0.35],
              [0.06, 0.44],
              [0, 0.46],
            ],
            q => 0.3 + 0.7 * q,
          );
        m.set(RUB, 0, 0.4);
        pad(m, sx * 0.81, 1.24, -1.46, 0.11, 0.18, 0.05, 0.02, 1);
        pane(m, sx * 0.81, 1.24, -1.435, 0.11, 0.18);
        m.bar([sx * 0.69, 1.16, -1.36], [sx * 0.8, 1.22, -1.45], 0.02);
      });
      // a strip across the nose, its rack with trays
      m.set('#fff6e8', 0, 0.7);
      both(sx => S.band(m, sx, uF(0, 0.3, 1), 0.66, 0.82, 0.01));
      chrome(m);
      for (const x of [-0.5, 0.5]) m.box(x, 1.99, 0.2, 0.03, 0.035, 2.2, '');
      for (const z of [-0.7, 0.2, 1.1]) m.box(0, 1.975, z, 1.06, 0.025, 0.04, '');
      m.set('#6a8a5c');
      for (const z of [-0.28, 0.62]) m.box(0, 2.01, z, 0.86, 0.09, 0.72, 'd');
      m.set(WHITE, 0.7, 0.1, 1);
      const P = plate('品川40', 'ふ', '83-87', '#e8c22c', '#16120c');
      m.sign(P, 0, 0.47, 1.625, 0.3);
      m.set(WHITE, 0.3, 0.1, 1);
      m.move(0, 0, -1.69, PI).sign(P, 0, 0.32, 0, 0.3).pop();
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.48,
        y: 0.74,
        zf: -1.66,
        zr: 1.64,
        w: 0.85,
        extra: m => {
          m.set([1, 0.7, 0.4], 0.09, 0);
          pool(m, 0, 2.7, 1.1, 1.2, 0.026, 12, 1.9);
        },
      }),
  });

  // ---------------------------------------------------------------- 5. supper on two wheels
  const lid = atlas.draw(40, 38, g => {
      R(g, 0, 0, 40, 38, '#fff2cc');
      R(g, 0, 0, 40, 3, '#b01028');
      R(g, 0, 35, 40, 3, '#b01028');
      Atlas.text(g, 'そば', 4, 3, '#b01028', 16);
      Atlas.text(g, '宵月', 4, 18, '#22161c', 16);
    }),
    order = tile(38, 20, '#fff2cc', text('出前', 3, 2, '#b01028')),
    ZA = -0.64,
    ZB = 0.6,
    NAVY = [lin('#24305a'), 0.012, 0.2],
    JEANS = [lin('#2c3a56'), 0.01, 0.15],
    SKIN = [lin('#d6a684'), 0.03, 0.2],
    PALE = [lin('#f1efe8'), 0.05, 0.75];
  const scooter = kind({
    name: 'Scooter',
    length: 1.9,
    width: 0.7,
    mass: 260,
    kmh: [34, 46],
    paints: ['#d8342a', '#2f78b8', '#f0b21a', '#2f9a6a'],
    wheel: [0.24, 0.1, [[0.7, 0.7, 0.72], 0, 0.7, 14], 0.02],
    // each wheel twice, back to back: a hub cap on both sides
    at: [ZA, ZB].flatMap(z => [
      [-0.004, z],
      [0.004, z],
    ]),
    lamps(m) {
      m.set(INDICATOR, 5, 0.6, 13);
      for (const s of [-1, 1]) {
        pad(m, s * 0.25, 0.93, -0.55, 0.09, 0.07, 0.06, 0.02, 1);
        pad(m, s * 0.25, 0.68, 0.82, 0.09, 0.07, 0.06, 0.02, 1);
      }
      m.set(RED, 2.8, 0.7, 12);
      m.box(0, 0.705, 0.925, 0.16, 0.05, 0.02, '');
    },
    body() {
      const m = new Mesher(),
        arc = (z, r, a0, a1, w, n = 6) => {
          // a mudguard: a strip bent over the wheel
          for (let i = 0; i < n; i++) {
            const p = k => {
                const a = a0 + ((a1 - a0) * k) / n;
                return [z + Math.sin(a) * r, 0.24 + Math.cos(a) * r];
              },
              a = p(i),
              b = p(i + 1);
            m.quad([-w, a[1], a[0]], [-w, b[1], b[0]], [w, b[1], b[0]], [w, a[1], a[0]]);
            m.quad([w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]], [-w, a[1], a[0]]);
          }
        };
      // the machine: fork, leg shield, floor, the body under the seat, engine and pipe
      chrome(m);
      both(s => m.bar([s * 0.07, 0.24, ZA], [s * 0.07, 0.78, -0.47], 0.04, 6));
      m.set(dark);
      pad(m, 0, 0.27, 0.5, 0.2, 0.2, 0.44, 0.05, 1);
      m.bar([0.13, 0.24, 0.36], [0.15, 0.28, 0.86], 0.09, 8);
      m.set(...HI);
      arc(ZA, 0.29, -1.2, 0.9, 0.065);
      pad(m, 0, 0.62, -0.44, 0.42, 0.62, 0.07, 0.03, 2);
      pad(m, 0, 0.86, -0.49, 0.3, 0.2, 0.14, 0.05, 2);
      pad(m, 0, 0.29, -0.1, 0.36, 0.07, 0.66, 0.03, 1);
      // lofted from the floor to the tail: high over the engine, drawn in to a point behind
      m.push(new THREE.Matrix4().makeRotationX(PI / 2));
      limb(
        m,
        [
          [0, 0.06, -0.52, 0.13, 0.2],
          [0, 0.12, -0.53, 0.165, 0.215],
          [0, 0.3, -0.545, 0.185, 0.205],
          [0, 0.5, -0.585, 0.18, 0.165],
          [0, 0.7, -0.64, 0.145, 0.115],
          [0, 0.87, -0.675, 0.085, 0.065],
        ],
        14,
      );
      m.pop();
      m.set('#0d0d12', 0, 0.5);
      both(s => {
        for (let i = 0; i < 3; i++) m.box(s * 0.183, 0.5 + i * 0.035, 0.3, 0.012, 0.014, 0.17, '');
      });
      chrome(m);
      both(s => m.bar([s * 0.188, 0.63, 0.14], [s * 0.15, 0.7, 0.68], 0.014));
      m.set(...PALE);
      both(s => m.bar([s * 0.2, 0.34, -0.47], [s * 0.21, 0.9, -0.43], 0.022, 6));
      pad(m, 0, 0.98, -0.44, 0.24, 0.09, 0.14, 0.03, 1);
      m.set('#0d0d12', 0, 0.6);
      pad(m, 0, 0.77, 0.3, 0.28, 0.09, 0.56, 0.04, 2);
      // handlebar, mirrors, the lamp
      both(s => {
        chrome(m);
        m.bar([0, 1.0, -0.44], [s * 0.3, 1.02, -0.34], 0.024, 6);
        m.set(RUB, 0, 0.3);
        m.bar([s * 0.22, 1.02, -0.37], [s * 0.34, 1.025, -0.33], 0.038, 6);
        m.bar([s * 0.22, 1.03, -0.38], [s * 0.31, 1.2, -0.38], 0.012);
        blob(m, s * 0.32, 1.23, -0.38, 0.055, 0.055, 0.02, 10, 5);
      });
      chrome(m);
      m.move(0, 0.86, -0.555, 0, -PI / 2)
        .cyl(0, -0.03, 0, 0.095, 0.095, 0.05, 14)
        .pop();
      m.set(LAMP, 7, 0.5, 10);
      m.move(0, 0.86, -0.58, 0, -PI / 2)
        .cyl(0, 0, 0, 0.08, 0.075, 0.012, 14)
        .pop();
      // the carrier and the box: paint, a white lid, its name lit by the tail lamp's own bulb
      chrome(m);
      both(s => {
        m.bar([s * 0.14, 0.78, 0.5], [s * 0.18, 0.86, 0.92], 0.024);
        m.bar([s * 0.12, 0.5, 0.6], [s * 0.18, 0.86, 0.86], 0.02);
      });
      m.box(0, 0.84, 0.68, 0.44, 0.02, 0.5, '');
      m.set(...HI);
      pad(m, 0, 1.08, 0.69, 0.5, 0.44, 0.48, 0.03, 1);
      m.set(...PALE);
      pad(m, 0, 1.32, 0.69, 0.53, 0.07, 0.51, 0.025, 1);
      m.set(WHITE, 0.6, 0.1, 1);
      m.sign(lid, 0, 0.9, 0.934, 0.38, 0.37);
      both(s =>
        m
          .move(s * 0.254, 0, 0.69, (s * PI) / 2)
          .sign(order, 0, 0.98, 0, 0.36, 0.19)
          .pop(),
      );
      // tail lamp, reflector, plate
      m.set('#0d0d12', 0, 0.5);
      pad(m, 0, 0.67, 0.88, 0.2, 0.14, 0.08, 0.02, 1);
      m.set(RED, 2.2, 0.6, 11);
      m.box(0, 0.625, 0.922, 0.17, 0.075, 0.01, '');
      m.set(WHITE, 0.7, 0.1, 1);
      m.sign(plate('港区', 'あ', '12-06', '#e6ebe2', '#0d4c2f'), 0, 0.48, 0.925, 0.2);
      // the rider: happi coat over a jersey, white helmet, his mind on the noodles
      both(s => {
        m.set(...JEANS);
        m.bar([s * 0.09, 0.86, 0.3], [s * 0.18, 0.76, -0.1], 0.15, 8);
        m.bar([s * 0.18, 0.77, -0.1], [s * 0.13, 0.4, -0.06], 0.11, 8);
        blob(m, s * 0.18, 0.76, -0.1, 0.075, 0.075, 0.075, 8, 5);
        m.set(...PALE);
        pad(m, s * 0.13, 0.37, -0.12, 0.09, 0.08, 0.26, 0.03, 1);
        m.set(...NAVY);
        m.bar([s * 0.19, 1.3, 0.2], [s * 0.29, 1.08, 0.02], 0.12, 8);
        blob(m, s * 0.19, 1.3, 0.2, 0.075, 0.075, 0.075, 8, 5);
        m.bar([s * 0.29, 1.09, 0.02], [s * 0.29, 1.04, -0.2], 0.1, 8);
        m.set(...SKIN);
        m.bar([s * 0.29, 1.045, -0.18], [s * 0.285, 1.035, -0.34], 0.06, 7);
      });
      m.set(...NAVY);
      limb(
        m,
        [
          [0, 0.8, 0.31, 0.18, 0.15],
          [0, 0.98, 0.3, 0.165, 0.125],
          [0, 1.16, 0.26, 0.195, 0.13],
          [0, 1.3, 0.21, 0.2, 0.115],
          [0, 1.39, 0.18, 0.09, 0.08],
          [0, 1.44, 0.17, 0.055, 0.055],
        ],
        12,
      );
      m.set(...PALE);
      limb(
        m,
        [
          [0, 0.93, 0.305, 0.176, 0.14],
          [0, 0.99, 0.302, 0.17, 0.132],
        ],
        12,
      );
      both(s => m.bar([s * 0.05, 1.36, 0.09], [s * 0.05, 0.98, 0.17], 0.03)); // the white collar of his coat
      m.set(...SKIN);
      blob(m, 0, 1.52, 0.13, 0.095, 0.115, 0.105, 12, 8);
      m.set(...PALE);
      blob(m, 0, 1.565, 0.14, 0.13, 0.13, 0.145, 14, 8, 0, 0.56);
      m.box(0, 1.535, 0.0, 0.19, 0.016, 0.07, '');
      m.set('#0d0d12', 0, 0.4);
      both(s => m.bar([s * 0.105, 1.55, 0.12], [s * 0.05, 1.41, 0.08], 0.014));
      return m;
    },
    glow: () => carGlow({ x: 0.02, y: 0.86, zf: -0.6, zr: 0.94, w: 0.5, beam: 0.03, tail: 0.09 }),
  });
  // it leans into a bend, wheels and all, and stands with a foot down when it has stopped. Nobody tells it how it turns: it looks
  const make = scooter.make;
  scooter.make = () => {
    const o = make(),
      set = o.update,
      tilt = new THREE.Group(),
      [car, wheels] = o.group.children;
    tilt.add(car, wheels);
    o.group.add(tilt);
    let tip = 0,
      was = null;
    o.update = p => {
      set(p);
      const v = Math.abs(p.speed || 0),
        dt = p.dt || 0,
        h = o.group.rotation.y,
        turned = was === null ? 0 : Math.atan2(Math.sin(h - was), Math.cos(h - was));
      if (dt) was = h;
      const want = v < 0.8 ? 0.12 : Math.atan((dt && Math.abs(turned) < 0.4 ? turned / dt : 0) * (v / 9.81));
      tip += (Math.max(-0.5, Math.min(0.5, want)) - tip) * (1 - Math.exp(-dt * 6));
      tilt.rotation.z = tip;
    };
    return o;
  };
  return [coach, flatbed, king, florist, scooter];
}
