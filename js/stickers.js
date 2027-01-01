// The forty stickers of the paint shop and one that is won, drawn in code as small pixel pictures. Each is drawn four times as large with plain
// canvas paths, then every pixel takes the colour that covers most of it, so edges stay hard, and a dark line goes round.
// Nothing touches the page until raster() is first called, so Node can import the list.

/** Palette indices (js/livery.js) a sticker may use: m is the colour the player changes, a and b stay */
const S = (name, m, a, b, draw, o = {}) => ({ name, m, a, b, draw, w: 48, h: 48, ...o });
const WHITE = 0,
  CREAM = 1,
  RED = 2,
  ORANGE = 3,
  YELLOW = 5,
  GREEN = 6,
  TEAL = 7,
  CYAN = 8,
  BLUE = 9,
  NAVY = 10,
  VIOLET = 11,
  PINK = 12,
  GREY = 13,
  GOLD = 15;
const TAU = Math.PI * 2;

/** The drawing tools. Roles: 'm' main, 'w' white, 'k' ink, 'a' and 'b' the sticker's own */
function kit(g) {
  const ROLE = { m: '#ff0000', w: '#00ff00', k: '#0000ff', a: '#ffff00', b: '#ff00ff', 0: '#000000' };
  const paint = r => {
    g.globalCompositeOperation = r === '0' ? 'destination-out' : 'source-over';
    g.fillStyle = g.strokeStyle = ROLE[r];
  };
  const path = pts => {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[0], pts[1]);
  };
  const K = {
    g,
    dot(r, x, y, rad) {
      paint(r);
      g.beginPath();
      g.arc(x, y, rad, 0, TAU);
      g.fill();
    },
    oval(r, x, y, rx, ry, rot = 0) {
      paint(r);
      g.beginPath();
      g.ellipse(x, y, rx, ry, rot, 0, TAU);
      g.fill();
    },
    box(r, x, y, w, h) {
      paint(r);
      g.fillRect(x, y, w, h);
    },
    poly(r, ...pts) {
      paint(r);
      path(pts);
      g.closePath();
      g.fill();
    },
    line(r, w, ...pts) {
      paint(r);
      g.lineWidth = w;
      g.lineCap = g.lineJoin = 'round';
      path(pts);
      g.stroke();
    },
    arc(r, w, x, y, rad, a0 = 0, a1 = TAU) {
      paint(r);
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(x, y, rad, a0, a1);
      g.stroke();
    },
    /** a shape from an SVG path string */
    d(r, s, w) {
      paint(r);
      const p = new Path2D(s);
      if (w) {
        g.lineWidth = w;
        g.lineCap = g.lineJoin = 'round';
        g.stroke(p);
      } else g.fill(p);
    },
    text(r, s, x, y, size) {
      paint(r);
      g.font = `${size}px DotGothic16, monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, x, y);
      g.lineWidth = 0.7; // thickened, so that thin strokes survive
      g.strokeStyle = ROLE[r];
      g.strokeText(s, x, y);
    },
    star(r, x, y, rad, inner = 0.42, n = 5) {
      const p = [];
      for (let i = 0; i < n * 2; i++) {
        const a = (i / (n * 2)) * TAU - TAU / 4,
          q = i % 2 ? rad * inner : rad;
        p.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      K.poly(r, ...p);
    },
    /** draw inside a turn about x, y */
    at(x, y, a, fn, sx = 1, sy = 1) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(sx, sy);
      fn();
      g.restore();
    },
  };
  return K;
}

const neon = (chars, size) => k => {
  const w = 24 + chars.length * 16;
  k.d('m', `M7 4H${w - 7}Q${w - 4} 4 ${w - 4} 7V25Q${w - 4} 28 ${w - 7} 28H7Q4 28 4 25V7Q4 4 7 4Z`);
  k.box('k', 7, 7, w - 14, 18);
  k.text('w', chars, w / 2, 16.5, size);
  for (const x of [10, w - 10]) k.dot('a', x, 16, 1.6);
};

export const STICKERS = [
  S('Crescent moon', YELLOW, CREAM, CYAN, k => {
    k.dot('m', 22, 25, 19);
    k.dot('0', 31, 18, 16);
    k.star('a', 36, 13, 7, 0.34, 4);
    k.star('a', 41, 27, 4.5, 0.34, 4);
    k.dot('b', 30, 37, 1.6);
    k.line('a', 1.6, 9, 24, 11, 31, 15, 36);
  }),
  S('Moon and cloud', YELLOW, WHITE, VIOLET, k => {
    k.dot('m', 27, 20, 17);
    k.dot('a', 21, 14, 3.5);
    k.dot('a', 33, 22, 2.2);
    for (const [y, x0, x1, r] of [
      [31, 3, 33, 'b'],
      [38, 13, 45, 'b'],
    ]) {
      k.line(r, 6.5, x0 + 3, y, x1 - 3, y);
      k.dot(r, x0 + 11, y - 3, 4.5);
      k.line('w', 1.6, x0 + 4, y - 0.5, x1 - 9, y - 0.5);
    }
  }),
  S('Great wave', BLUE, WHITE, CYAN, k => {
    k.d('m', 'M2 42C4 26 12 8 29 6C40 5 46 13 44 20C40 14 32 14 30 20C28 27 36 33 46 32V42Z');
    k.d('b', 'M9 39C10 27 17 15 28 12C22 19 22 30 31 38Z');
    k.d('w', 'M26 6C39 2 49 13 43 21C42 15 38 13 35 14C38 9 31 7 26 6Z');
    for (const [x, y, r] of [
      [44, 22, 2.6],
      [39, 16, 2.2],
      [37, 24, 1.6],
      [33, 27, 1.3],
      [23, 7, 2],
      [17, 11, 1.6],
    ])
      k.dot('w', x, y, r);
    k.d('w', 'M2 40Q8 35 14 40Q20 35 26 40Q32 35 38 40Q42 37 46 39V44H2Z');
  }),
  S(
    'Wave crest',
    TEAL,
    CREAM,
    NAVY,
    k => {
      k.d('a', 'M2 30A22 22 0 0 1 46 30Z');
      const scale = (x, y) => {
        for (const [r, c] of [
          [11, 'm'],
          [8.6, 'a'],
          [6.2, 'm'],
          [3.8, 'a'],
          [1.6, 'm'],
        ])
          k.d(c, `M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z`);
      };
      k.g.save();
      k.g.beginPath();
      k.g.arc(24, 30, 21, Math.PI, TAU);
      k.g.clip();
      for (const [x, y] of [
        [13, 17],
        [35, 17],
        [2, 23.5],
        [24, 23.5],
        [46, 23.5],
        [13, 30],
        [35, 30],
      ])
        scale(x, y);
      k.g.restore();
      k.arc('b', 2.4, 24, 30, 21, Math.PI, TAU);
      k.line('b', 3, 3, 30.5, 45, 30.5);
    },
    { h: 34 },
  ),
  S('Saxophone', GOLD, CREAM, PINK, k => {
    k.line('m', 4.5, 9, 9, 16, 6, 21, 9);
    k.line('m', 7, 21, 9, 23, 33);
    k.d('m', 'M19.500 31C20 45 38 46 38 30L43 17L30 20L31 30C31 36 27 36 26.500 30Z');
    k.oval('k', 36.5, 18.5, 5.5, 2.2, -0.22);
    k.line('a', 1.4, 20.5, 12, 22, 32);
    for (let i = 0; i < 5; i++) k.dot('w', 24.5 + i * 0.3, 14 + i * 4.3, 1.5);
    k.line('k', 2.2, 8, 9.5, 11.5, 8);
    k.dot('b', 38, 7, 2.6);
    k.line('b', 1.8, 40, 7, 40, 1.5, 44, 3);
  }),
  S('Trumpet', GOLD, CREAM, CYAN, k => {
    k.line('m', 4.5, 4, 23, 34, 23);
    k.d('m', 'M30 21Q38 20 44 11V37Q38 27 30 26Z');
    k.line('m', 3.4, 13, 24, 13, 32, 28, 32, 28, 24);
    for (const x of [17, 22.5, 28]) {
      k.box('m', x - 1.7, 13, 3.4, 10);
      k.box('a', x - 2.4, 10.5, 4.8, 3);
    }
    k.line('a', 1.6, 7, 22.5, 30, 22.5);
    k.box('a', 2, 20, 3, 7);
    k.oval('k', 43.5, 24, 1.8, 11);
    k.dot('b', 9, 9, 2.4);
    k.line('b', 1.7, 11, 9, 11, 3, 15, 5);
    k.dot('b', 38, 43, 2.4);
    k.line('b', 1.7, 40, 43, 40, 37);
  }),
  S('Record', RED, CREAM, GREY, k => {
    k.dot('k', 24, 24, 21.5);
    for (const r of [18.5, 14.5, 11]) k.arc('b', 1, 24, 24, r, -2.6, -1.1);
    for (const r of [18.5, 14.5, 11]) k.arc('b', 1, 24, 24, r, 0.5, 2);
    k.dot('m', 24, 24, 8.5);
    k.arc('a', 1.4, 24, 24, 6, 3.4, 6);
    k.box('a', 19.5, 27, 9, 1.8);
    k.dot('k', 24, 24, 1.8);
  }),
  S(
    'Cassette',
    PINK,
    CREAM,
    CYAN,
    k => {
      k.d('m', 'M5 4H43Q46 4 46 7V30Q46 33 43 33H5Q2 33 2 30V7Q2 4 5 4Z');
      k.box('a', 6, 7, 36, 18);
      k.box('b', 6, 9, 36, 3);
      k.box('m', 6, 13, 36, 1.6);
      k.d('k', 'M13 16H35Q39 16 39 20Q39 24 35 24H13Q9 24 9 20Q9 16 13 16Z');
      for (const x of [15, 33]) {
        k.dot('w', x, 20, 3);
        k.dot('k', x, 20, 1.3);
      }
      k.box('b', 20, 18, 8, 4);
      k.poly('k', 11, 33, 14, 27, 34, 27, 37, 33);
      for (const x of [17, 24, 31]) k.dot('a', x, 30, 1.3);
    },
    { h: 36 },
  ),
  S('Microphone', GREY, WHITE, GOLD, k => {
    k.d('m', 'M14 13Q14 3 24 3Q34 3 34 13V23Q34 31 24 31Q14 31 14 23Z');
    for (const y of [9, 14, 19, 24]) k.line('k', 1.5, 17, y, 31, y);
    k.line('a', 2, 19, 6, 19, 27);
    k.box('b', 13, 16, 22, 3);
    k.arc('b', 2.6, 24, 20, 14, 0.25, Math.PI - 0.25);
    k.box('b', 22.5, 33, 3, 9);
    k.d('b', 'M13 45Q13 40 24 40Q35 40 35 45Z');
  }),
  S(
    'Piano keys',
    CREAM,
    WHITE,
    RED,
    k => {
      k.box('k', 1, 3, 62, 24);
      k.box('b', 2, 4, 60, 3);
      for (let i = 0; i < 9; i++) k.box('m', 2.5 + i * 6.6, 8, 5.6, 17);
      for (const i of [0, 1, 3, 4, 5, 7]) k.box('k', 6.6 + i * 6.6, 8, 4, 10);
      for (let i = 0; i < 9; i++) k.box('w', 3 + i * 6.6, 21, 4.6, 1.4);
    },
    { w: 64, h: 30 },
  ),
  S('Music notes', PINK, CYAN, YELLOW, k => {
    k.oval('m', 11, 36, 7, 5.5, -0.35);
    k.oval('m', 31, 31, 7, 5.5, -0.35);
    k.line('m', 3.4, 16.5, 35, 16.5, 11);
    k.line('m', 3.4, 36.5, 30, 36.5, 6);
    k.poly('m', 15, 9, 38, 4, 38, 12, 15, 17);
    k.oval('a', 39, 42, 4, 3.2, -0.35);
    k.line('a', 2.4, 42, 41, 42, 28, 46, 32);
    k.star('b', 7, 10, 5, 0.34, 4);
  }),
  S('Cocktail', PINK, CYAN, GREEN, k => {
    k.poly('w', 5, 10, 43, 10, 25.5, 29, 22.5, 29);
    k.poly('m', 10, 15, 38, 15, 25, 28, 23, 28);
    k.box('w', 22.5, 28, 3, 13);
    k.d('w', 'M13 44Q13 40 24 40Q35 40 35 44Z');
    k.line('a', 2, 29, 26, 37, 3);
    k.dot('b', 30.5, 19, 4);
    k.dot('a', 31.5, 18, 1.3);
    k.line('a', 1.4, 14, 17, 21, 24);
    k.dot('w', 12, 5, 1.6);
    k.dot('w', 20, 3, 1.1);
  }),
  S('Whisky on ice', ORANGE, WHITE, CYAN, k => {
    k.poly('m', 9, 25, 39, 25, 36.5, 39, 11.5, 39);
    for (const [x, y, a, s] of [
      [18, 23, -0.25, 13],
      [30.5, 27, 0.35, 11],
    ])
      k.at(x, y, a, () => {
        k.box('b', -s / 2, -s / 2, s, s);
        k.box('w', -s / 2 + 2, -s / 2 + 2, s - 6, 2);
        k.box('w', -s / 2 + 2, -s / 2 + 2, 2, s - 6);
      });
    k.line('w', 2.6, 6.5, 7, 11, 42, 37, 42, 41.5, 7);
    k.box('w', 11, 39, 26, 5);
    k.line('a', 1.6, 14, 41.5, 27, 41.5);
    k.line('a', 1.8, 10.5, 12, 12, 21);
    k.line('w', 2, 6.5, 7, 41.5, 7);
    k.star('a', 33, 15, 4.5, 0.3, 4);
  }),
  S('Coffee', RED, CREAM, ORANGE, k => {
    k.arc('m', 4, 35, 27, 7, -1.3, 1.5);
    k.d('m', 'M9 19H36V28Q36 40 22.500 40Q9 40 9 28Z');
    k.oval('a', 22.5, 19.5, 13.5, 3);
    k.oval('b', 22.5, 19.5, 11, 1.9);
    k.oval('m', 23, 43, 20, 3);
    k.line('w', 2.4, 17, 14, 14, 10, 18, 6, 16, 3);
    k.line('w', 2.4, 27, 14, 24, 10, 28, 6, 26, 3);
    k.dot('a', 22.5, 30, 5);
    k.dot('m', 24.5, 28.5, 4);
  }),
  S(
    'Crane in flight',
    WHITE,
    RED,
    GREY,
    k => {
      // far wing, body, near wing, neck and legs
      k.d('b', 'M28 22C32 12 42 5 62 3C57 7 58 8 54 10C56 11 52 13 49 14C50 16 45 17 43 19Q38 24 32 24Z');
      k.d('m', 'M20 22Q30 18 40 25Q44 28 39 30Q28 32 20 26Z');
      k.d('m', 'M24 25C20 15 13 8 2 7C6 11 3 12 8 14C5 16 10 17 11 19C10 21 15 22 17 24Q22 28 30 27Z');
      k.line('k', 2.4, 3, 8, 9, 10);
      k.line('k', 2.4, 8, 14, 13, 15);
      k.line('k', 2.4, 56, 5, 61, 3.5);
      k.line('m', 3.2, 40, 27, 48, 24, 54, 24);
      k.dot('m', 54.5, 24, 3);
      k.dot('a', 54, 21.8, 2);
      k.line('k', 1.8, 57, 25, 62, 27);
      k.dot('k', 55, 24, 0.9);
      k.line('k', 1.5, 22, 27, 10, 34, 3, 35);
      k.line('k', 1.5, 24, 29, 15, 37);
      k.d('k', 'M20 23L12 27L21 27Z');
    },
    { w: 64, h: 40 },
  ),
  S('Paper crane', RED, CREAM, ORANGE, k => {
    k.poly('b', 25, 28, 31, 3, 36, 28);
    k.poly('m', 2, 8, 24, 27, 17, 31);
    k.poly('m', 14, 29, 26, 22, 37, 29, 26, 41);
    k.poly('m', 14, 6, 27, 30, 18, 29);
    k.poly('b', 33, 27, 46, 9, 38, 32);
    k.poly('a', 14, 6, 22, 29, 18, 29);
    k.poly('a', 26, 22, 26, 41, 37, 29);
    k.poly('m', 2, 8, 9, 10, 8, 14);
    k.line('k', 1, 26, 22, 26, 40);
  }),
  S('Tanuki', ORANGE, CREAM, GREEN, k => {
    for (const s of [-1, 1]) {
      k.dot('m', 24 + s * 14, 12, 7);
      k.dot('k', 24 + s * 14, 12, 3.4);
    }
    k.oval('m', 24, 27, 20, 17);
    k.oval('a', 24, 35, 13, 9);
    for (const s of [-1, 1]) {
      k.oval('k', 24 + s * 9, 25, 8, 5.5, s * 0.45);
      k.dot('w', 24 + s * 8, 24, 2.8);
      k.dot('k', 24 + s * 7.6, 24.3, 1.5);
    }
    k.poly('a', 21, 20, 27, 20, 24, 30);
    k.oval('k', 24, 31.5, 3.4, 2.4);
    k.line('k', 1.3, 24, 33, 24, 37);
    k.arc('k', 1.3, 20.5, 36, 3.5, 0.2, 1.8);
    k.arc('k', 1.3, 27.5, 36, 3.5, 1.3, 2.9);
    k.oval('b', 27, 8, 9, 4.5, -0.35);
    k.line('k', 1, 19, 11, 35, 5);
  }),
  S('Lucky cat', WHITE, RED, GOLD, k => {
    k.poly('m', 8, 16, 10, 2, 21, 9);
    k.poly('m', 40, 16, 38, 2, 27, 9);
    k.poly('a', 11, 11, 12, 5.5, 17, 9);
    k.poly('a', 37, 11, 36, 5.5, 31, 9);
    k.oval('m', 24, 33, 15, 13);
    k.oval('m', 24, 18, 17, 13);
    // the raised paw
    k.oval('m', 40, 27, 5.5, 9);
    k.arc('k', 1.2, 40, 27, 6.8, 1.6, 4.3);
    k.line('k', 1.1, 38.5, 19, 38.5, 22.5);
    k.line('k', 1.1, 42, 19, 42, 22.5);
    for (const s of [-1, 1]) {
      k.arc('k', 2, 24 + s * 7.5, 18, 3, Math.PI + 0.35, TAU - 0.35);
      k.line('k', 1, 24 + s * 9, 22, 24 + s * 17, 21);
      k.line('k', 1, 24 + s * 9, 24, 24 + s * 16, 25.5);
    }
    k.poly('a', 22, 21, 26, 21, 24, 23.5);
    k.arc('k', 1.2, 22, 23.5, 2.2, 0.2, 2.6);
    k.arc('k', 1.2, 26, 23.5, 2.2, 0.5, 2.9);
    k.line('a', 3.6, 12, 29, 24, 31.5, 36, 29);
    k.dot('b', 24, 33.5, 3.6);
    k.line('k', 1, 24, 34, 24, 37);
    k.oval('b', 18, 41, 6.5, 4.5, -0.25);
    k.line('k', 1, 15, 41, 21, 40.5);
  }),
  S('Koi', ORANGE, WHITE, CYAN, k => {
    // seen from above, swimming round
    k.arc('b', 2, 24, 25, 21.5, 2.5, 3.9);
    k.arc('b', 2, 24, 25, 21.5, 5.9, 7);
    k.d('b', 'M7 9Q10 6 13 9Q10 12 7 9ZM38 41Q41 38 44 41Q41 44 38 41Z');
    // tail, fins, body
    k.d('w', 'M16 34C14 39 9 41 3 40C8 42 9 44 8 47C13 45 17 45 20 47C19 43 20 39 21 36Z');
    k.d('w', 'M20 19Q9 18 8 27Q15 26 21 24ZM34 24Q40 33 34 39Q31 32 29 29Z');
    k.d('w', 'M36 3C44 5 44 16 38 23C31 31 24 30 21 36L16 34C15 26 19 19 23 13C27 6 30 2 36 3Z');
    k.d('m', 'M34 4C40 4 42 9 40 12C36 10 33 12 30 9Q31 5 34 4Z');
    k.d('m', 'M24 14C28 13 34 16 35 20C33 24 29 27 26 27C27 23 21 21 21 19Z');
    k.d('m', 'M17 29Q21 28 23 32L21 36L16 34Z');
    k.d('m', 'M4 41L10 42L9 45Z');
    k.line('k', 1.2, 34, 14, 26, 22, 20, 32);
    k.dot('k', 33.5, 7, 1.5);
    k.dot('k', 40, 14, 1.5);
    k.line('w', 1.2, 39, 5, 45, 2, 46, 5);
  }),
  S('Daruma', RED, CREAM, GOLD, k => {
    k.d('m', 'M24 3C38 3 45 16 45 29C45 40 37 45 24 45C11 45 3 40 3 29C3 16 10 3 24 3Z');
    k.d('a', 'M24 9C33 9 37 15 37 21C37 28 31 30 24 30C17 30 11 28 11 21C11 15 15 9 24 9Z');
    for (const s of [-1, 1]) {
      k.d('k', s < 0 ? 'M12 16Q16 11 22 15L22 17.500Q17 15 13 18Z' : 'M36 16Q32 11 26 15L26 17.500Q31 15 35 18Z');
      k.dot('w', 24 + s * 6.5, 21, 3.8);
      k.arc('k', 1.1, 24 + s * 6.5, 21, 3.8);
      k.line('k', 1.3, 24, 26.5, 24 + s * 4, 25, 24 + s * 9, 28.5);
    }
    k.dot('k', 17.5, 21.3, 2.2);
    k.line('b', 2.6, 24, 33, 24, 43);
    k.line('b', 2.2, 15, 33, 12, 37, 14, 42);
    k.line('b', 2.2, 33, 33, 36, 37, 34, 42);
  }),
  S('Fox mask', WHITE, RED, GOLD, k => {
    k.d('m', 'M5 3L17 13H31L43 3L42 22Q42 32 33 37L24 46L15 37Q6 32 6 22Z');
    k.poly('a', 8.5, 8, 15, 14, 9, 19);
    k.poly('a', 39.5, 8, 33, 14, 39, 19);
    k.d('a', 'M24 9Q28 16 24 23Q20 16 24 9Z');
    for (const s of [-1, 1]) {
      const f = x => 24 + s * x;
      k.d('k', `M${f(4)} 27Q${f(9)} 20 ${f(15)} 21Q${f(11)} 26 ${f(4)} 27Z`);
      k.line('a', 1.6, f(4), 29, f(11), 26.5, f(16), 20);
      k.line('b', 1.4, f(9), 33, f(15), 31);
      k.line('a', 1.4, f(9), 36, f(14), 34.5);
    }
    k.d('k', 'M21 38H27L24 41.500Z');
    k.line('a', 1.2, 24, 41, 24, 44);
  }),
  S('Night cat', NAVY, YELLOW, PINK, k => {
    k.d('m', 'M14 45Q9 34 15 26L14 10L21 16Q25 14.500 29 16L36 10L35 26Q40 33 36 45Z');
    k.d('m', 'M34 45Q47 44 45 32Q44 26 39 27Q36 30 40 32Q42 40 33 39Z');
    for (const x of [20.5, 29.5]) {
      k.oval('a', x, 23, 3, 2.6);
      k.box('k', x - 0.6, 20.8, 1.3, 4.4);
    }
    k.poly('b', 23.5, 27.5, 26.5, 27.5, 25, 29.4);
    for (const s of [-1, 1]) k.line('w', 0.9, 25 + s * 4, 29, 25 + s * 14, 27.5);
    k.line('b', 2.4, 17, 33, 25, 35, 33, 33);
    k.dot('a', 25, 37.5, 2.4);
  }),
  S(
    'Red lantern',
    RED,
    CREAM,
    GOLD,
    k => {
      k.line('b', 1.6, 18, 1, 18, 6);
      k.box('k', 9, 5, 18, 5);
      k.d('m', 'M9 10H27Q35 15 35 26Q35 37 27 42H9Q1 37 1 26Q1 15 9 10Z');
      for (const y of [13, 39.5]) k.line('k', 1, 6, y, 30, y);
      k.d('a', 'M10 16H26Q31 19 31 26Q31 33 26 36H10Q5 33 5 26Q5 19 10 16Z');
      k.text('k', '酒', 18, 26, 16);
      k.box('k', 9, 42, 18, 4);
      k.line('b', 1.8, 15, 46, 15, 51);
      k.line('b', 1.8, 18, 46, 18, 53);
      k.line('b', 1.8, 21, 46, 21, 51);
    },
    { w: 36, h: 56, text: true },
  ),
  S(
    'Tea house',
    TEAL,
    CREAM,
    ORANGE,
    k => {
      k.dot('b', 52, 10, 7);
      k.d('m', 'M2 17Q12 15 16 6H46Q50 15 62 17V21H2Z');
      for (let x = 20; x < 46; x += 6) k.line('k', 1, x, 8, x - 2, 19);
      k.box('a', 8, 21, 48, 22);
      k.box('k', 6, 21, 52, 2);
      // the curtain over the door, in three flaps
      k.box('m', 22, 23, 20, 9);
      k.line('k', 1.2, 28.7, 25, 28.7, 32);
      k.line('k', 1.2, 35.3, 25, 35.3, 32);
      k.text('w', '茶', 32, 27.5, 9);
      k.box('k', 25, 33, 14, 10);
      for (const x of [11, 45]) {
        k.box('b', x, 26, 9, 11);
        k.line('k', 1, x + 4.5, 26, x + 4.5, 37);
        k.line('k', 1, x, 31.5, x + 9, 31.5);
      }
      k.box('k', 4, 43, 56, 3);
    },
    { w: 64, h: 48, text: true },
  ),
  S('Torii', RED, CREAM, GOLD, k => {
    k.dot('b', 24, 26, 13);
    k.d('k', 'M2 6Q24 12 46 6L45 11Q24 17 3 11Z');
    k.d('m', 'M4 10Q24 16 44 10L43 16Q24 20 5 16Z');
    k.box('m', 8, 22, 32, 4.5);
    k.box('m', 22, 17, 4, 6);
    k.poly('m', 11, 17, 16.5, 17, 15.5, 43, 10, 43);
    k.poly('m', 37, 17, 31.5, 17, 32.5, 43, 38, 43);
    k.box('k', 8.5, 41, 8.5, 4);
    k.box('k', 31, 41, 8.5, 4);
    k.line('a', 1.6, 2, 46, 46, 46);
  }),
  S(
    'Radio tower',
    RED,
    WHITE,
    CYAN,
    k => {
      k.line('b', 1.4, 3, 9, 6, 6);
      k.arc('b', 1.5, 18, 7, 8, 2.6, 3.7);
      k.arc('b', 1.5, 18, 7, 13, 2.75, 3.55);
      k.arc('b', 1.5, 18, 7, 8, -0.55, 0.55);
      k.arc('b', 1.5, 18, 7, 13, -0.4, 0.4);
      k.line('m', 1.8, 18, 2, 18, 14);
      k.line('m', 2.6, 15.5, 14, 4, 54);
      k.line('m', 2.6, 20.5, 14, 32, 54);
      for (const [y, w] of [
        [21, 4.5],
        [29, 7],
        [38, 9.5],
        [47, 12],
      ]) {
        k.line('m', 1.6, 18 - w, y, 18 + w, y);
        k.line('m', 1, 18 - w, y, 18 + w + 1.5, y + 7);
        k.line('m', 1, 18 + w, y, 18 - w - 1.5, y + 7);
      }
      k.box('a', 11.5, 27, 13, 4);
      k.box('a', 15, 13, 6, 3);
      k.dot('a', 18, 2.5, 1.8);
    },
    { w: 36, h: 56 },
  ),
  S(
    'Last train',
    GREEN,
    CREAM,
    YELLOW,
    k => {
      k.d('a', 'M10 1H38Q46 1 46 10V39H2V10Q2 1 10 1Z');
      // the sign over the windows
      k.box('k', 6, 3, 36, 18);
      k.text('b', '終電', 24, 12.2, 16);
      for (const x of [6, 26]) {
        k.box('k', x, 23, 16, 8);
        k.line('w', 1.2, x + 3, 29, x + 7, 25);
      }
      k.box('m', 2, 32, 44, 7);
      for (const x of [9, 39]) {
        k.dot('k', x, 35.5, 3.2);
        k.dot('b', x, 35.5, 2);
      }
      k.box('k', 6, 39, 36, 3);
      k.line('k', 2, 14, 42, 9, 47);
      k.line('k', 2, 34, 42, 39, 47);
      for (const y of [44, 46.6]) k.line('k', 1.2, 13, y, 35, y);
    },
    { text: true },
  ),
  S('Palm evening', VIOLET, ORANGE, YELLOW, k => {
    k.dot('a', 27, 25, 19);
    k.dot('b', 27, 20, 12);
    for (const [y, h] of [
      [25, 1.5],
      [30, 2.2],
      [36, 3],
    ])
      k.box('0', 6, y, 42, h);
    k.d('k', 'M11 46Q17 32 15 17L18.500 17Q22 32 16 46Z');
    for (const d of [
      'M17 17Q8 9 1 18Q9 14 17 19Z',
      'M17 17Q14 4 3 5Q12 8 15 18Z',
      'M17 17Q23 4 34 8Q24 8 19 18Z',
      'M17 17Q29 12 33 24Q26 17 17 19Z',
      'M17 18Q9 20 8 29Q12 22 18 20Z',
    ])
      k.d('k', d);
    k.line('m', 3, 3, 45.5, 45, 45.5);
  }),
  S(
    'Night city',
    NAVY,
    YELLOW,
    PINK,
    k => {
      k.dot('a', 49, 9, 7);
      k.dot('0', 53, 6.5, 6);
      for (const [x, y, w] of [
        [2, 18, 9],
        [12, 9, 10],
        [23, 20, 8],
        [32, 4, 9],
        [42, 17, 11],
        [54, 23, 8],
      ]) {
        k.box('m', x, y, w, 36 - y);
        for (let j = y + 3; j < 32; j += 5) for (let i = x + 2; i + 2 < x + w; i += 4) if ((i * 7 + j * 3) % 5 < 3) k.box('a', i, j, 2, 2);
      }
      k.line('m', 1.4, 36.5, 4, 36.5, 0);
      k.box('b', 1, 35, 62, 3);
    },
    { w: 64, h: 40 },
  ),
  S('Umbrella', CYAN, WHITE, BLUE, k => {
    k.d('m', 'M2 24Q4 5 24 5Q44 5 46 24Q40 19 35 24Q30 19 24 24Q18 19 13 24Q8 19 2 24Z');
    k.d('a', 'M24 5Q15 11 13 23Q18 19 24 24Q30 19 35 23Q33 11 24 5Z');
    k.line('b', 2.2, 24, 2, 24, 5);
    k.line('a', 2.4, 24, 24, 24, 39);
    k.arc('a', 2.4, 20, 39, 4, 0, Math.PI);
    for (const [x, y] of [
      [8, 30],
      [14, 38],
      [34, 31],
      [40, 38],
      [31, 43],
      [5, 43],
    ])
      k.line('b', 2, x + 1.5, y, x, y + 4);
  }),
  S('Sakura', PINK, WHITE, GOLD, k => {
    for (let i = 0; i < 5; i++)
      k.at(24, 25, (i / 5) * TAU, () => {
        k.d('m', 'M0 0C-7 -4 -12 -12 -9 -18Q-6 -23 -2 -21.500L0 -18L2 -21.500Q6 -23 9 -18C12 -12 7 -4 0 0Z');
        k.d('a', 'M0 -2C-3 -6 -5 -10 -3.500 -13Q0 -11 0 -8Q0 -11 3.500 -13C5 -10 3 -6 0 -2Z');
      });
    for (let i = 0; i < 5; i++)
      k.at(24, 25, ((i + 0.5) / 5) * TAU, () => {
        k.line('b', 1.2, 0, 0, 0, -8);
        k.dot('b', 0, -9, 1.6);
      });
    k.dot('b', 24, 25, 3);
  }),
  S('Maple leaf', RED, ORANGE, GOLD, k => {
    k.d(
      'm',
      'M24 2L28 13L34 9L32.500 21L44 14L41 22L47 24L37 31L39 36L27 34L25 37L23 37L21 34L9 36L11 31L1 24L7 22L4 14L15.500 21L14 9L20 13Z',
    );
    k.line('a', 1.5, 24, 33, 24, 10);
    for (const [x, y] of [
      [37, 19],
      [39, 26],
      [11, 19],
      [9, 26],
    ])
      k.line('a', 1.3, 24, 32, x, y);
    k.line('b', 2.6, 24, 34, 24, 40, 28, 46);
  }),
  S('Fireworks', PINK, YELLOW, CYAN, k => {
    const burst = (x, y, r, c, n, d) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + d;
        k.line(c, 2, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
        k.dot(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.5);
      }
    };
    burst(20, 18, 17, 'm', 12, 0);
    burst(20, 18, 8, 'a', 8, 0.3);
    burst(37, 34, 10, 'b', 9, 0.2);
    k.dot('w', 20, 18, 2.2);
    k.dot('w', 37, 34, 1.6);
    k.line('a', 1.5, 8, 46, 11, 39, 14, 36);
  }),
  S('Lightning', YELLOW, WHITE, ORANGE, k => {
    k.poly('b', 30, 3, 12, 27, 22, 27, 14, 46, 42, 19, 30, 19, 40, 3);
    k.poly('m', 26, 2, 7, 26, 18, 26, 9, 45, 36, 19, 25, 19, 35, 2);
    k.line('a', 2, 25, 6, 12, 23);
  }),
  S(
    'Flame',
    RED,
    YELLOW,
    ORANGE,
    k => {
      // long flames running back from the front of the car
      k.d(
        'm',
        'M2 16C2 7 9 3 17 3C30 3 34 9 62 3C50 9 45 11 40 12C50 12 55 14 64 13C52 18 44 18 37 18C46 21 52 25 60 29C40 27 34 23 27 24C24 29 17 30 11 28C5 26 2 22 2 16Z',
      );
      k.d(
        'b',
        'M5 16C5 10 10 7 16 7C25 7 30 11 46 8C38 12 34 13 30 14C38 15 42 15 48 16C40 18 34 17 29 17C34 20 38 21 43 24C30 23 26 19 21 21C18 26 9 26 7 22Z',
      );
      k.d('a', 'M8 16C8 12 12 11 16 11C21 11 24 13 32 12C28 15 25 15 22 15.500C26 17 29 17 33 19C24 19 21 17 18 19C15 23 8 22 8 16Z');
    },
    { w: 66, h: 32 },
  ),
  S(
    'Chequered flag',
    WHITE,
    RED,
    GREY,
    k => {
      k.g.save();
      const cloth = 'M9 6Q19 0 28 6Q37 12 46 6V30Q37 36 28 30Q19 24 9 30Z';
      k.d('m', cloth);
      k.g.clip(new Path2D(cloth));
      for (let i = 0; i < 6; i++)
        for (let j = -1; j < 6; j++) {
          if ((i + j) & 1) continue;
          const x = 9 + i * 6.2,
            dy = x => 6 - Math.sin(((x - 9) / 37) * TAU) * 4.5;
          k.poly('k', x, dy(x) + j * 6.2, x + 6.2, dy(x + 6.2) + j * 6.2, x + 6.2, dy(x + 6.2) + (j + 1) * 6.2, x, dy(x) + (j + 1) * 6.2);
        }
      k.g.restore();
      k.line('b', 3, 7, 4, 7, 45);
      k.dot('a', 7, 4, 2.6);
    },
    { h: 48 },
  ),
  S(
    'Winged wheel',
    RED,
    WHITE,
    GREY,
    k => {
      for (const s of [-1, 1]) {
        const f = x => 36 + s * x;
        for (const [y, len, rise] of [
          [9, 34, 5],
          [16, 29, 2],
          [23, 22, 0],
        ]) {
          k.d('a', `M${f(8)} ${y}Q${f(22)} ${y - 1} ${f(len)} ${y - rise}Q${f(len - 2)} ${y + 6} ${f(len - 9)} ${y + 6}L${f(8)} ${y + 6}Z`);
          k.line('b', 1.2, f(10), y + 4.6, f(len - 9), y + 4);
        }
      }
      k.dot('k', 36, 18, 14);
      k.arc('a', 2, 36, 18, 9.5);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - TAU / 4;
        k.line('a', 2.4, 36, 18, 36 + Math.cos(a) * 9, 18 + Math.sin(a) * 9);
      }
      k.dot('m', 36, 18, 3.6);
      k.arc('m', 1.6, 36, 18, 12.5);
    },
    { w: 72, h: 36 },
  ),
  S('Night wind', CYAN, PINK, WHITE, neon('夜風', 15), { w: 56, h: 32, text: true }),
  S('Midnight', PINK, CYAN, WHITE, neon('真夜中', 15), { w: 72, h: 32, text: true }),
  S('Jazz', YELLOW, PINK, WHITE, neon('ジャズ', 15), { w: 72, h: 32, text: true }),
  // a prize: not on the sheet until wanted level 1 (js/wanted.js)
  S('Wanted', RED, YELLOW, WHITE, neon('手配中', 15), { w: 72, h: 32, text: true, prize: 'wanted' }),
  // the sponsors of the fan club (js/fanclub.js): each is given when its deal is done
  S('Stardust Cider', PINK, YELLOW, CYAN, neon('星屑', 15), { w: 56, h: 32, text: true, prize: 'stardust' }),
  S('Kazahana', CYAN, WHITE, PINK, neon('風花', 15), { w: 56, h: 32, text: true, prize: 'kazahana' }),
  S('Hinode Camera', RED, YELLOW, WHITE, neon('日の出', 15), { w: 72, h: 32, text: true, prize: 'hinode' }),
];

const ROLES = [
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
  [255, 255, 0],
  [255, 0, 255],
];
const cache = [];
const SS = 4;

/** Sticker i as {w, h, px}: px holds 0 for nothing, 1 main, 2 white, 3 ink, 4 a, 5 b. Made once, in a page */
export function raster(i) {
  if (cache[i]) return cache[i];
  const def = STICKERS[i],
    { w, h } = def,
    c = document.createElement('canvas');
  c.width = w * SS;
  c.height = h * SS;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(SS, SS);
  def.draw(kit(g));
  const d = g.getImageData(0, 0, c.width, c.height).data,
    px = new Uint8Array(w * h),
    n = [0, 0, 0, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      n.fill(0);
      let solid = 0;
      for (let j = 0; j < SS; j++)
        for (let k = 0; k < SS; k++) {
          const q = ((y * SS + j) * w * SS + x * SS + k) * 4;
          if (d[q + 3] < 128) continue;
          solid++;
          let best = 0,
            bd = 1e9;
          ROLES.forEach(([r, gr, b], r_) => {
            const e = (d[q] - r) ** 2 + (d[q + 1] - gr) ** 2 + (d[q + 2] - b) ** 2;
            if (e < bd) ((bd = e), (best = r_));
          });
          if (bd < 9000) n[best]++;
        }
      if (solid < (SS * SS) / 2) continue;
      let best = 0;
      for (let r = 1; r < 5; r++) if (n[r] > n[best]) best = r;
      px[y * w + x] = best + 1;
    }
  // a dark line round the outside
  const out = px.slice();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (
        !px[y * w + x] &&
        ((x && px[y * w + x - 1]) || (x < w - 1 && px[y * w + x + 1]) || (y && px[(y - 1) * w + x]) || (y < h - 1 && px[(y + 1) * w + x]))
      )
        out[y * w + x] = 3;
  return (cache[i] = { w, h, px: out });
}
