// The covers of the house records, each painted once from a few shapes: one look for each label (station), one picture for each song.
// `sleeve(canvas or its context, title)` paints 96 x 96 pixels, always the same for a title. The pen is also used by js/clubrooms.js.
import { STATIONS } from './radio.js';

export const SIZE = 96;
const { PI, sin, cos, round, hypot, min, max, floor } = Math;

/** Small random numbers from a text or number, always the same ones */
export function dice(seed) {
  let n = 7;
  for (const c of String(seed)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
  };
}
export const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const x = rgb(a),
    y = rgb(b);
  return (
    '#' +
    x
      .map((v, i) =>
        round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DIGITS = { 0: 31599, 1: 11415, 2: 29671, 3: 29647, 4: 23497, 5: 31183, 6: 31215, 7: 29257, 8: 31727, 9: 31695, B: 27566 };

/** Shapes without soft edges on a 2D context */
export function pen(g) {
  const box = (c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(round(x), round(y), round(w), round(h)));
  const poly = (c, pts) => {
    g.fillStyle = c;
    const ys = pts.map(p => p[1]),
      y1 = min(Math.ceil(max(...ys)), g.canvas.height);
    for (let y = max(0, floor(min(...ys))); y < y1; y++) {
      const xs = [];
      pts.forEach(([ax, ay], i) => {
        const [bx, by] = pts[(i + 1) % pts.length],
          m = y + 0.5;
        if (ay > m !== by > m) xs.push(ax + ((m - ay) / (by - ay)) * (bx - ax));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = round(xs[i]);
        g.fillRect(a, y, max(1, round(xs[i + 1]) - a), 1);
      }
    }
  };
  const oval = (c, x, y, rx, ry = rx, hole = 0) => {
    g.fillStyle = c;
    for (let j = floor(y - ry); j <= y + ry; j++) {
      const at = r => {
        const k = 1 - ((j + 0.5 - y) / (ry * r)) ** 2;
        return k > 0 ? Math.sqrt(k) * rx * r : 0;
      };
      const w = round(at(1)),
        i = hole ? round(at(hole)) : 0;
      if (!w) continue;
      if (!i) g.fillRect(round(x) - w, j, w * 2, 1);
      else (g.fillRect(round(x) - w, j, w - i, 1), g.fillRect(round(x) + i, j, w - i, 1));
    }
  };
  const line = (c, x0, y0, x1, y1, t = 1) => {
    const n = Math.ceil(max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1,
      o = (t - 1) / 2;
    g.fillStyle = c;
    for (let i = 0; i <= n; i++) g.fillRect(round(x0 + ((x1 - x0) * i) / n - o), round(y0 + ((y1 - y0) * i) / n - o), t, t);
  };
  return {
    g,
    box,
    poly,
    line,
    oval,
    ring: (c, x, y, r, t, ry = r) => oval(c, x, y, r, ry, max(0.01, (r - t) / r)),
    /** A run of colours from top to bottom (or left to right), in dots */
    fade(x, y, w, h, stops, across) {
      const im = g.getImageData(x, y, w, h),
        cs = stops.map(rgb),
        n = cs.length - 1;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const t = (across ? i / w : j / h) * n * 5 + (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16 - 0.5,
            v = max(0, min(n, round(t) / 5)),
            k = min(n - 1, floor(v)),
            f = v - k,
            o = (j * w + i) * 4;
          for (let q = 0; q < 3; q++) im.data[o + q] = cs[k][q] + (cs[k + 1][q] - cs[k][q]) * f;
          im.data[o + 3] = 255;
        }
      g.putImageData(im, x, y);
    },
    /** Light from a lamp */
    glow(c, x, y, r, a = 0.6) {
      const q = g.createRadialGradient(x, y, 0, x, y, r),
        [R, G, B] = rgb(c);
      for (const [s, k] of [[0, 1], [0.35, 0.42], [0.7, 0.1], [1, 0]]) q.addColorStop(s, `rgba(${R},${G},${B},${a * k})`); // prettier-ignore
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.restore();
    },
    /** Rays from a point, n of them, every second one painted */
    rays(c, x, y, n, turn = 0, r = 140) {
      for (let i = 0; i < n; i++) {
        const a = ((i * 2 + turn) * PI) / n,
          b = a + PI / n;
        poly(c, [
          [x, y],
          [x + cos(a) * r, y + sin(a) * r],
          [x + cos(b) * r, y + sin(b) * r],
        ]);
      }
    },
    digits(c, text, x, y, k = 1) {
      for (const d of String(text)) {
        for (let i = 0; i < 15; i++) if ((DIGITS[d] >> (14 - i)) & 1) box(c, x + (i % 3) * k, y + floor(i / 3) * k, k, k);
        x += 4 * k;
      }
    },
  };
}

/** ink, deep, the label's colour, light, and one colour from somewhere else */
const LABEL = {
  deep: ['#071426', '#143c66', '#5fc8ff', '#eaf6ff', '#ffab66'],
  alley: ['#1a1206', '#7a5608', '#ffd84a', '#fff6d0', '#ff5a3a'],
  disco: ['#22081e', '#82206c', '#ff8fe0', '#ffe9fa', '#8fe8ff'],
  rave: ['#0c1406', '#3f6212', '#c8ff4a', '#f6ffe0', '#ff4fa0'],
  dub: ['#04181a', '#10605a', '#4fe0c8', '#e0fff8', '#ffcf8a'],
  trance: ['#120a2c', '#44309a', '#a58bff', '#f0eaff', '#ff9a5a'],
};
const turned = (p, x, y, a, w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]); // prettier-ignore

const COVERS = {
  'Coat Check Romance'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 96, [deep, ink]);
    p.box(light, 0, 15, 96, 2);
    [6, 27, 48, 69, 90].forEach((x, i) => {
      const k = [mix(ink, c, 0.25), mix(deep, c, 0.35), light, hot, mix(ink, c, 0.3)][i];
      p.line(light, x, 16, x, 21);
      p.poly(k, [[x - 3, 21], [x + 3, 21], [x + 11, 29], [x + 13, 62], [x + 9, 63], [x + 9, 80], [x - 9, 80], [x - 9, 63], [x - 13, 62], [x - 11, 29]]); // prettier-ignore
      p.box(mix(k, ink, 0.35), x, 30, 1, 50);
      p.poly(mix(k, ink, 0.45), [[x - 4, 21], [x + 4, 21], [x, 34]]); // prettier-ignore
      for (const y of [44, 54, 64]) p.box(ink, x + 3, y, 2, 2);
    });
    p.poly(light, [[40, 50], [60, 44], [63, 48], [41, 56]]); // prettier-ignore
    p.box(c, 64, 70, 17, 12);
    p.box(ink, 66, 72, 2, 2);
    p.digits(ink, '27', 70, 73);
  },
  'Two Floors Down'(p, [ink, deep, c, light, hot]) {
    p.box(light, 0, 0, 96, 96);
    for (let i = 0; i < 6; i++) p.box(c, 0, 8 + i * 8, 30 + i * 11, 8);
    for (let i = 0; i < 6; i++) p.box(deep, 0, 8 + i * 8 + 6, 30 + i * 11, 2);
    for (let i = 0; i < 7; i++) p.box(ink, 84 - i * 13, 56 + i * 6, 96, 60);
    for (let i = 0; i < 7; i++) p.box(deep, 84 - i * 13, 56 + i * 6, 13, 2);
    p.box(hot, 60, 64, 14, 32);
    p.box('#fff3dc', 62, 66, 10, 30);
    p.box(ink, 66, 74, 4, 4);
    p.poly(ink, [[64, 79], [72, 79], [71, 96], [65, 96]]); // prettier-ignore
    p.digits(deep, '2', 76, 10, 4);
  },
  'Missed the Last Train'(p, [ink, deep, c, light]) {
    p.fade(0, 0, 96, 40, [ink, deep]);
    p.box(mix(ink, '#000000', 0.3), 0, 40, 96, 56);
    p.poly(mix(deep, c, 0.25), [[0, 52], [44, 40], [40, 96], [0, 96]]); // prettier-ignore
    p.poly('#ffd84a', [[38, 42], [44, 40], [42, 96], [28, 96]]); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const y = 44 + i * i * 1.25;
      p.box(mix(ink, c, 0.28), 52 - i * 1.5, y, 8 + i * 6, 1 + i / 2);
    }
    p.line(light, 53, 41, 54, 95, 2);
    p.line(light, 57, 41, 84, 95, 2);
    p.box('#0b0e18', 50, 30, 11, 11);
    p.box('#ff3a3a', 51, 36, 3, 3);
    p.box('#ff3a3a', 57, 36, 3, 3);
    p.glow('#ff3030', 55, 37, 26, 0.9);
    for (const x of [8, 24]) p.box(mix(deep, c, 0.5), x, 22, 2, 30);
    p.box(mix(deep, c, 0.5), 0, 20, 38, 3);
    p.oval(light, 74, 18, 12);
    p.oval(ink, 74, 18, 10);
    p.line(light, 74, 18, 75, 10, 1);
    p.line(light, 74, 18, 79, 23, 2);
  },
  'Umbrella Stand'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 96, [c, mix(c, deep, 0.6)]);
    const one = (x, y, r, a, b) => {
      p.oval(mix(deep, ink, 0.4), x + 3, y + 4, r);
      p.oval(a, x, y, r);
      for (let i = 0; i < 8; i += 2) {
        const q = (i * PI) / 4 + 0.2;
        p.poly(b, [[x, y], [x + cos(q) * r, y + sin(q) * r], [x + cos(q + PI / 8) * r, y + sin(q + PI / 8) * r], [x + cos(q + PI / 4) * r, y + sin(q + PI / 4) * r]]); // prettier-ignore
      }
      p.oval(light, x, y, 1.6);
    };
    one(20, 18, 20, ink, deep);
    one(76, 12, 19, light, mix(light, c, 0.4));
    one(84, 52, 20, deep, ink);
    one(14, 62, 19, mix(c, light, 0.5), deep);
    one(48, 84, 21, ink, mix(deep, c, 0.3));
    one(82, 88, 15, light, c);
    one(49, 45, 21, hot, mix(hot, '#ffffff', 0.45));
  },
  'Ice in the Glass'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 96, [ink, deep, c]);
    p.box(mix(deep, ink, 0.5), 0, 78, 96, 18);
    p.oval(mix(hot, deep, 0.4), 48, 82, 40, 8);
    p.glow(hot, 48, 70, 50, 0.5);
    p.poly(mix(deep, c, 0.5), [[18, 12], [78, 12], [70, 84], [26, 84]]); // prettier-ignore
    p.poly('#b2521c', [[21, 38], [75, 38], [70, 80], [26, 80]]); // prettier-ignore
    p.poly(hot, [[21, 38], [75, 38], [74, 46], [22, 46]]); // prettier-ignore
    const ice = (x, y, a, s) => {
      p.poly(light, turned(p, x, y, a, s, s));
      p.poly(mix(light, c, 0.6), turned(p, x + 1, y + 1, a, s - 3, s - 3));
      p.poly('#ffffff', turned(p, x - 3, y - 4, a, s / 3, 1.5));
    };
    ice(39, 40, 0.35, 12);
    ice(59, 52, -0.25, 12);
    p.line(light, 18, 12, 26, 84, 2);
    p.line(light, 78, 12, 70, 84, 2);
    p.box(light, 26, 82, 45, 3);
    p.box('#ffffff', 27, 18, 2, 50);
  },
  "Someone Else's Lighter"(p, [ink, deep, c, light, hot]) {
    p.box(ink, 0, 0, 96, 96);
    p.glow(hot, 48, 30, 60, 0.75);
    const flame = (k, w, h, y) => p.poly(k, [[48, y - h], [48 + w * 0.5, y - h * 0.5], [48 + w, y - h * 0.15], [48 + w * 0.6, y + w * 0.5], [48 - w * 0.6, y + w * 0.5], [48 - w, y - h * 0.15], [48 - w * 0.3, y - h * 0.55]]); // prettier-ignore
    flame('#ff5a1e', 12, 38, 46);
    flame('#ffb02e', 8.5, 28, 47);
    flame('#fff3c0', 5, 15, 48);
    p.box('#2f6ad8', 45, 50, 7, 4);
    p.box(mix(c, ink, 0.35), 36, 55, 24, 8);
    for (let x = 37; x < 59; x += 4) p.box(ink, x, 57, 2, 4);
    p.box(mix(light, c, 0.4), 32, 63, 32, 33);
    p.box(light, 34, 63, 4, 33);
    p.box(mix(c, deep, 0.5), 58, 63, 6, 33);
    p.poly('#ff4a5a', [[48, 88], [40, 79], [42, 75], [46, 75], [48, 78], [50, 75], [54, 75], [56, 79]]); // prettier-ignore
    p.line(light, 64, 60, 78, 50, 3);
  },
  'Vending Machine Light'(p, [ink, , c, light, hot]) {
    p.box(ink, 0, 0, 96, 96);
    const K = [c, hot, '#4fd0ff', light, '#59ffa8', '#ff8fe0'],
      d = dice('cans');
    for (let j = 0; j < 4; j++) {
      p.box(mix(c, light, 0.75), 0, 4 + j * 21, 96, 17);
      p.box('#ffffff', 0, 4 + j * 21, 96, 2);
      for (let i = 0; i < 8; i++) {
        const x = 3 + i * 12,
          y = 7 + j * 21,
          k = K[floor(d() * 6)];
        if (i === 5 && j === 2) {
          p.box(ink, x - 1, y - 1, 10, 15);
          continue;
        }
        p.box(mix(k, ink, 0.45), x, y, 8, 13);
        p.box(k, x + 1, y, 6, 13);
        p.box('#ffffff', x + 2, y + 1, 1, 11);
        p.box(mix(k, ink, 0.6), x + 1, y + 5 + (i % 3), 6, 3);
      }
      for (let i = 0; i < 8; i++) p.box(i === 5 && j === 2 ? hot : '#3ad06a', 5 + i * 12, 22 + j * 21, 4, 2);
    }
    p.box(c, 0, 88, 96, 8);
    p.box(ink, 30, 90, 36, 4);
  },
  'Skip the Puddle'(p, [ink, deep, c, light]) {
    p.box(c, 0, 0, 96, 96);
    p.box(mix(c, deep, 0.35), 0, 52, 96, 44);
    for (const [r, k] of [[46, ink], [39, '#4fa8ff'], [30, ink], [25, '#8fd0ff'], [16, ink], [12, light]]) p.oval(k, 48, 74, r, r * 0.4); // prettier-ignore
    // a high shoe in the air
    p.poly(ink, [[40, 6], [58, 6], [57, 28], [72, 35], [78, 42], [77, 47], [38, 47], [39, 30]]); // prettier-ignore
    p.poly(light, [[43, 9], [47, 9], [47, 38], [43, 40]]); // prettier-ignore
    for (const y of [14, 20, 26]) p.box(c, 50, y, 7, 2);
    p.box(light, 37, 45, 41, 5);
    p.box('#ff5a3a', 37, 47, 41, 1);
    for (const [x, y, s] of [[14, 50, 3], [22, 40, 4], [82, 56, 3], [88, 44, 4], [8, 36, 2], [30, 56, 2]]) (p.box(ink, x - 1, y - 1, s + 2, s + 3), p.box('#8fd0ff', x, y, s, s + 1)); // prettier-ignore
  },
  'Shutter Half Down'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 96, [c, light]);
    p.glow('#ffffff', 48, 70, 40, 0.5);
    p.poly(mix(c, deep, 0.75), [[24, 80], [72, 80], [96, 96], [0, 96]]); // prettier-ignore
    p.box(mix(deep, ink, 0.3), 0, 80, 96, 2);
    for (const [x, k] of [[36, ink], [49, ink], [63, hot], [73, hot]]) (p.box(k, x, 50, 6, 31), p.box(mix(k, ink, 0.5), x - 1, 79, 9, 4)); // prettier-ignore
    for (let y = 0; y < 58; y += 6) {
      p.box(mix(deep, ink, 0.35), 0, y, 96, 6);
      p.box(mix(deep, c, 0.35), 0, y, 96, 2);
      p.box(ink, 0, y + 5, 96, 1);
    }
    p.box(ink, 0, 58, 96, 5);
    p.box(c, 42, 59, 12, 2);
    p.poly(c, [[12, 12], [34, 12], [34, 34], [12, 34]]); // prettier-ignore
    p.digits(ink, 'B1', 15, 17, 2);
  },
  'Platform Boots'(p, [ink, deep, c, light, cool]) {
    p.box(deep, 0, 0, 96, 96);
    p.rays(mix(deep, c, 0.45), 52, 44, 12, 0.4);
    const boot = (o, k) => {
      const P = a => a.map(([x, y]) => [x + o, y]);
      p.poly(k, P([[22, 2], [42, 2], [43, 42], [58, 52], [62, 62], [18, 62], [20, 40]])); // prettier-ignore
      p.poly(mix(k, '#ffffff', 0.6), P([[25, 4], [29, 4], [28, 50], [24, 50]])); // prettier-ignore
      for (const [y, q] of [[62, light], [67, cool], [72, light], [77, c], [82, light]]) p.poly(q, P([[17, y], [62, y], [63, y + 5], [16, y + 5]])); // prettier-ignore
      p.poly(deep, P([[34, 74], [44, 74], [46, 88], [32, 88]])); // prettier-ignore
      p.box(ink, 16 + o, 87, 48, 2);
    };
    boot(28, ink);
    boot(-4, c);
    for (const [x, y] of [[74, 12], [84, 26], [8, 40], [62, 8]]) (p.box(light, x - 3, y, 7, 1), p.box(light, x, y - 3, 1, 7)); // prettier-ignore
  },
  'Silver Ceiling'(p, [ink, deep, c, light, cool]) {
    p.fade(0, 0, 96, 96, [ink, deep]);
    const d = dice('ball');
    for (let i = 0; i < 46; i++) p.box(d() > 0.5 ? c : mix(c, cool, 0.6), d() * 94, d() * 94, 2, 2);
    p.box(light, 47, 0, 2, 14);
    for (let y = -36; y <= 36; y += 5)
      for (let a = -90; a < 90; a += 11) {
        const r = Math.sqrt(37 * 37 - y * y),
          x0 = sin((a * PI) / 180) * r,
          x1 = sin(((a + 11) * PI) / 180) * r,
          v = max(0, 0.95 - hypot(x0 + 14, y + 14) / 52) + (d() - 0.5) * 0.45;
        p.box(v > 0.75 ? '#ffffff' : v > 0.5 ? light : v > 0.25 ? mix(c, light, 0.3) : v > 0.08 ? mix(deep, c, 0.5) : v > -0.1 ? deep : mix(deep, ink, 0.6), 48 + x0, 50 + y, max(1, x1 - x0 - 0.6), 4); // prettier-ignore
      }
    for (const [x, y, s] of [[32, 34, 9], [70, 66, 5]]) (p.box('#ffffff', x - s, y, s * 2 + 1, 1), p.box('#ffffff', x, y - s, 1, s * 2 + 1)); // prettier-ignore
  },
  'One More Photograph'(p, [ink, deep, c, light, cool]) {
    p.box(c, 0, 0, 96, 96);
    for (let i = -96; i < 96; i += 16) p.poly(mix(c, light, 0.35), [[i, 96], [i + 8, 96], [i + 104, 0], [i + 96, 0]]); // prettier-ignore
    const shot = (x, y, a, sky, who) => {
      p.poly(mix(deep, ink, 0.3), turned(p, x + 3, y + 4, a, 23, 27));
      p.poly('#fffaf0', turned(p, x, y, a, 23, 27));
      const at = (u, v) => [x + u * cos(a) - (v - 4) * sin(a), y + u * sin(a) + (v - 4) * cos(a)];
      p.poly(sky, turned(p, ...at(0, 0), a, 19, 19));
      for (const [u, k] of who) {
        const [hx, hy] = at(u, 0);
        p.poly(k, [at(u - 7, 19), at(u - 6, 8), at(u + 6, 8), at(u + 7, 19)]);
        p.oval(mix(k, '#ffc8a0', 0.85), hx, hy, 5.5);
      }
    };
    shot(28, 32, -0.26, deep, [[0, cool]]);
    shot(68, 34, 0.22, cool, [[0, ink]]);
    shot(48, 62, -0.06, '#4a1a78', [
      [-8, cool],
      [8, c],
    ]);
    p.rays('#ffffff', 74, 14, 8, 0.2, 15);
  },
  'Hands Up, Shibaura'(p, [ink, deep, c, light, hot]) {
    p.box(deep, 0, 0, 96, 96);
    p.rays(c, 48, 100, 16, 0.5);
    p.oval(hot, 48, 46, 23);
    p.oval(light, 48, 46, 17);
    const d = dice('hands');
    for (const [x, y, s, t] of [
      [12, 44, 1, -3],
      [32, 30, 1.15, -2],
      [52, 38, 1.1, 1],
      [70, 26, 1.2, 3],
      [87, 46, 1, 3],
    ]) {
      // prettier-ignore
      p.poly(ink, [[x - 4 * s, y + 8], [x + 4 * s, y + 8], [x + 5 * s + t, 96], [x - 6 * s + t, 96]]); // prettier-ignore
      p.oval(ink, x, y + 2, 6 * s, 7 * s);
      for (let i = 0; i < 4; i++)
        p.line(ink, x - 5 * s + i * 3.4 * s, y, x - 7.5 * s + i * 5 * s, y - 11 * s - (i % 3 ? 3 : 0) - d() * 2, 2);
      p.line(ink, x + 4 * s, y + 4, x + 10 * s, y - 2 * s, 2);
      p.box(hot, x - 4 * s, y + 13, 8 * s + 1, 3);
    }
  },
  'Acid Ramen'(p, [ink, deep, c, light, hot]) {
    p.box(hot, 0, 0, 96, 96);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) p.oval(mix(hot, ink, 0.28), 4 + i * 8, 4 + j * 8, 0.6 + j * 0.2); // prettier-ignore
    p.line(ink, 60, 46, 96, 4, 3);
    p.line(ink, 66, 48, 96, 14, 3);
    p.oval(ink, 46, 50, 40);
    p.oval(light, 46, 50, 38);
    p.oval(ink, 46, 50, 33);
    p.oval('#ffe23a', 46, 50, 31);
    for (let i = 0; i < 5; i++) p.ring(mix('#ffe23a', '#e08a00', 0.55), 46, 50, 29 - i * 6, 1);
    for (const x of [35, 57]) (p.oval(light, x, 41, 6, 8), p.oval('#ff9a1e', x, 42, 3.4, 4.6), p.box(ink, x - 1, 40, 3, 5)); // prettier-ignore
    for (let a = 0.35; a < PI - 0.3; a += 0.02) p.box(ink, 45 + cos(a) * 19, 52 + sin(a) * 17, 4, 4);
    p.box(c, 0, 90, 96, 6);
    for (let i = 0; i < 12; i++) p.box(ink, i * 8, 90, 4, 3);
  },
  'Sunrise on Pier Nine'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 60, [deep, c, light]);
    p.oval(hot, 48, 54, 28);
    for (let i = 0; i < 6; i++) p.box(mix(c, light, 0.5), 18, 34 + i * 5, 60, 1 + i * 0.5);
    p.box(ink, 0, 58, 96, 38);
    for (let j = 0; j < 9; j++) p.box(j % 2 ? hot : c, 48 - 27 + j * 2.5, 61 + j * 4, 54 - j * 5, 1);
    p.poly(deep, [[0, 66], [40, 58], [46, 58], [0, 96]]); // prettier-ignore
    for (const [x, t] of [[6, 1], [20, 0.75], [30, 0.5], [37, 0.35]]) p.box(mix(ink, deep, 0.6), x, 60 - 16 * t, 4 * t + 1, 46 * t); // prettier-ignore
    p.digits(ink, '9', 71, 7, 5);
    p.digits(light, '9', 70, 6, 5);
  },
  'Forklift Ballet'(p, [ink, deep, c, light, hot]) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) p.box((i + j) % 2 ? c : mix(c, light, 0.55), i * 12, j * 12, 12, 12);
    const { g } = p;
    for (let q = 0; q < 4; q++) {
      const t = canvas96(48),
        o = pen(t.getContext('2d'));
      o.box(q % 2 ? hot : ink, 12, 22, 18, 13);
      o.box(q % 2 ? hot : ink, 13, 9, 2, 14);
      o.box(q % 2 ? hot : ink, 13, 9, 14, 2);
      o.box(q % 2 ? hot : ink, 25, 9, 2, 14);
      o.box(light, 16, 13, 4, 4);
      o.box(deep, 33, 4, 2, 34);
      o.box(deep, 33, 36, 13, 2);
      o.box(light, 36, 24, 9, 11);
      for (const x of [16, 27]) (o.oval(ink, x, 36, 5), o.oval(light, x, 36, 2));
      g.save();
      g.translate(48, 48);
      g.rotate((q * PI) / 2);
      g.drawImage(t, 0, -48);
      g.restore();
    }
    p.oval(ink, 48, 48, 9);
    p.oval(c, 48, 48, 6);
  },
  'Whistle and Steam'(p, [ink, deep, c, light, hot]) {
    p.box(ink, 0, 0, 96, 96);
    p.poly(c, [[0, 0], [0, 96], [96, 96]]); // prettier-ignore
    const d = dice('steam');
    for (let i = 0; i < 26; i++) {
      const t = i / 26;
      p.oval(t < 0.35 ? '#ffffff' : t < 0.7 ? light : mix(light, c, 0.5), 58 + t * 34 + d() * 8, 40 - t * 30 + d() * 14, 6 + t * 10);
    }
    p.line(hot, 20, 62, 4, 96, 3);
    p.oval(ink, 34, 58, 21);
    p.oval(hot, 34, 58, 19);
    p.poly(ink, [[30, 37], [74, 37], [74, 53], [44, 56]]); // prettier-ignore
    p.poly(hot, [[31, 39], [72, 39], [72, 51], [42, 54]]); // prettier-ignore
    p.box(ink, 44, 39, 9, 7);
    p.oval(mix(hot, ink, 0.55), 33, 59, 9);
    p.oval(light, 35, 61, 4);
    p.box('#ffffff', 22, 46, 3, 8);
    p.box('#ffffff', 56, 41, 14, 2);
  },
  'Fire Exit Piano'(p, [ink, deep, c, light]) {
    p.box('#0f8a4a', 0, 0, 96, 60);
    p.box(light, 4, 4, 88, 52);
    p.box('#12a85a', 6, 6, 84, 48);
    p.box(light, 62, 10, 22, 44);
    p.box(ink, 65, 13, 16, 41);
    const M = '#f6ffe0'; // the one who runs
    p.oval(M, 44, 15, 5);
    p.poly(M, [[34, 21], [46, 21], [46, 37], [36, 38]]); // prettier-ignore
    p.line(M, 44, 24, 54, 30, 4);
    p.line(M, 54, 30, 60, 24, 3);
    p.line(M, 36, 23, 27, 30, 4);
    p.line(M, 27, 30, 22, 24, 3);
    p.line(M, 43, 36, 53, 43, 5);
    p.line(M, 53, 43, 50, 53, 4);
    p.line(M, 38, 37, 31, 45, 5);
    p.line(M, 31, 45, 18, 46, 4);
    p.box(ink, 0, 60, 96, 36);
    for (let i = 0; i < 8; i++) p.box(i === 2 || i === 4 ? c : light, i * 12, 61, 11, 35);
    for (const i of [1, 2, 4, 5, 6]) p.box(ink, i * 12 - 4, 61, 7, 21);
  },
  'Buoy Seven'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 66, [ink, deep]);
    for (const r of [44, 34, 24, 14]) p.ring(mix(deep, hot, 0.25 + (44 - r) / 60), 48, 18, r, 1);
    p.glow(hot, 48, 18, 34, 0.9);
    p.box(hot, 44, 13, 9, 9);
    p.box('#ffffff', 46, 15, 5, 5);
    p.poly(light, [[43, 22], [54, 22], [64, 68], [33, 68]]); // prettier-ignore
    for (const [y, w] of [[30, 7.4], [46, 11], [62, 14.5]]) p.poly('#d8402e', [[48.5 - w, y], [48.5 + w, y], [48.5 + w + 1.7, y + 8], [48.5 - w - 1.7, y + 8]]); // prettier-ignore
    p.digits(ink, '7', 46, 39, 2);
    p.poly(mix(deep, ink, 0.5), [[24, 66], [73, 66], [66, 76], [31, 76]]); // prettier-ignore
    for (let j = 0; j < 7; j++)
      for (let x = -8; x < 96; x += 1) {
        const y = 72 + j * 4 + sin((x + j * 9) / (6 + j)) * 1.6;
        p.box(j % 2 ? mix(ink, c, 0.25) : c, x, y, 1, j % 2 ? 4 : 2);
        if (!(j % 2)) p.box(mix(ink, deep, 0.7), x, y + 2, 1, 4);
      }
  },
  'Fog on the Quay'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 96, [mix(deep, ink, 0.4), mix(deep, c, 0.4), mix(c, light, 0.45)]);
    for (let i = 5; i >= 0; i--) {
      const t = i / 6,
        k = mix(ink, mix(c, light, 0.3), t * 0.85),
        x = 14 + i * 14 - i * i * 0.4,
        s = 1 - t * 0.62,
        y = 88 - i * 6;
      p.box(k, x, y - 74 * s, max(1, 4 * s), 74 * s);
      p.box(k, x, y - 74 * s, 14 * s, max(1, 3 * s));
      p.glow(hot, x + 13 * s, y - 70 * s, 20 * s + 3, 0.8);
      p.box('#fff3d0', x + 10 * s, y - 72 * s + 1, 6 * s, max(1, 3 * s));
      p.box(k, x - 5 * s, y - 3, 14 * s, 4);
      for (let q = 0; q < 96; q += 2) p.box(mix(c, light, 0.45), q + (i % 2), y - 2 + i, 1, 1);
    }
    for (let y = 74; y < 96; y += 3) p.box(mix(c, light, 0.7), ((y * 7) % 22) - 6, y, 60 + ((y * 5) % 30), 1);
    p.poly(ink, [[0, 96], [0, 86], [34, 92], [40, 96]]); // prettier-ignore
  },
  'Low Water'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 50, [ink, deep, c]);
    p.oval(light, 62, 34, 21);
    p.oval(mix(light, c, 0.3), 56, 29, 4);
    p.oval(mix(light, c, 0.3), 69, 39, 5);
    p.box(mix(deep, ink, 0.45), 0, 50, 96, 46);
    for (let j = 0; j < 11; j++) p.box(j % 3 ? mix(light, c, 0.4) : light, 62 - 20 + ((j * 7) % 9), 52 + j * 4, 34 - ((j * 5) % 13), 2);
    for (const [y, x, w] of [[58, 0, 34], [66, 4, 22], [75, 0, 40], [84, 10, 26], [91, 0, 50]]) p.box(mix(deep, c, 0.35), x, y, w, 1); // prettier-ignore
    for (const x of [10, 18, 27, 35]) p.line(ink, x, 40, x - 2, 84 - (x % 4) * 3, 2);
    p.poly(ink, [[4, 40], [4, 26], [22, 17], [42, 26], [42, 40]]); // prettier-ignore
    p.box(hot, 13, 29, 7, 7);
    p.box(hot, 26, 29, 7, 7);
    p.glow(hot, 23, 32, 20, 0.5);
    p.line(ink, 42, 40, 50, 48);
  },
  'First Train Out'(p, [ink, deep, c, light, hot]) {
    p.fade(0, 0, 96, 96, [ink, deep, hot]);
    p.rays(mix(deep, c, 0.4), 48, 52, 14, 0.3);
    p.poly(ink, [[22, 16], [32, 10], [64, 10], [74, 16], [78, 84], [18, 84]]); // prettier-ignore
    p.poly(c, [[25, 18], [34, 13], [62, 13], [71, 18], [74, 82], [22, 82]]); // prettier-ignore
    p.box(ink, 29, 23, 17, 23);
    p.box(ink, 50, 23, 17, 23);
    p.poly(mix(hot, light, 0.5), [[31, 40], [44, 27], [44, 32], [34, 43]]); // prettier-ignore
    p.box(light, 36, 15, 25, 5);
    p.box(hot, 38, 16, 12, 3);
    p.box(light, 22, 55, 52, 4);
    p.box(hot, 22, 60, 52, 3);
    for (const x of [31, 65]) (p.oval(ink, x, 70, 6), p.oval('#ffffff', x, 70, 4), p.glow('#fff0c0', x, 70, 26, 0.9));
    p.box(ink, 42, 68, 13, 10);
    p.box(ink, 18, 84, 60, 4);
    p.poly(light, [[30, 88], [34, 88], [20, 96], [12, 96]]); // prettier-ignore
    p.poly(light, [[62, 88], [66, 88], [84, 96], [76, 96]]); // prettier-ignore
  },
  'Window Seat to the Sun'(p, [ink, deep, c, light, hot]) {
    p.box(c, 0, 0, 96, 96);
    for (let x = 0; x < 96; x += 4) p.box(mix(c, deep, 0.18), x, 0, 1, 96);
    const frame = (k, o) => p.poly(k, [[14 + o, 20 + o], [22 + o, 10 + o], [84 - o, 10 + o], [90 - o, 20 + o], [90 - o, 66 - o], [84 - o, 74 - o], [22 + o, 74 - o], [14 + o, 66 - o]]); // prettier-ignore
    frame(ink, 0);
    frame(light, 2);
    p.fade(22, 16, 60, 52, ['#5a2a8a', hot, '#ffe9b0']);
    p.oval('#fffbe8', 58, 48, 13);
    p.glow('#ffd080', 58, 48, 34, 0.7);
    p.poly(mix(deep, hot, 0.3), [[22, 60], [36, 48], [46, 57], [60, 51], [82, 61], [82, 68], [22, 68]]); // prettier-ignore
    p.poly(ink, [[22, 64], [50, 60], [82, 65], [82, 68], [22, 68]]); // prettier-ignore
    for (const [x, y, w] of [[28, 24, 18], [56, 21, 20], [40, 31, 14]]) p.box('#ffb8a0', x, y, w, 2); // prettier-ignore
    p.box(light, 50, 16, 3, 52);
    p.poly(deep, [[0, 96], [0, 46], [8, 40], [22, 42], [28, 50], [30, 96]]); // prettier-ignore
    p.poly(mix(deep, c, 0.4), [[3, 96], [3, 50], [9, 44], [20, 46], [24, 96]]); // prettier-ignore
    p.box(light, 3, 50, 19, 10);
    p.box(deep, 30, 82, 66, 5);
  },
  'Six Hours Ahead'(p, [ink, deep, c, light, hot]) {
    p.box(ink, 0, 0, 96, 96);
    p.poly(hot, [[96, 0], [96, 96], [0, 96]]); // prettier-ignore
    const d = dice('sky');
    for (let i = 0; i < 40; i++) {
      const x = d() * 94,
        y = d() * (92 - x);
      p.box(d() > 0.7 ? light : c, x, y, 1, 1);
    }
    for (let i = 1; i < 5; i++) p.poly(mix(hot, '#ffe9b0', i / 4), [[96, i * 20], [96, i * 20 + 6], [i * 20 + 6, 96], [i * 20, 96]]); // prettier-ignore
    const clock = (x, y, r, face, hand, h, m) => {
      p.oval(hand, x, y, r);
      p.oval(face, x, y, r - 3);
      for (let i = 0; i < 12; i++) p.box(hand, x - 1 + sin((i * PI) / 6) * (r - 7), y - 1 - cos((i * PI) / 6) * (r - 7), 2, 2);
      p.line(hand, x, y, x + sin(m) * (r - 9), y - cos(m) * (r - 9), 2);
      p.line(hand, x, y, x + sin(h) * (r - 14), y - cos(h) * (r - 14), 3);
    };
    clock(33, 34, 27, deep, light, 0, 0.5);
    clock(66, 65, 24, '#fff6e4', ink, PI, 0.5);
  },
};
function canvas96(n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return c;
}
/** A record nobody has heard of yet: rings and stripes from its name */
function other(p, [ink, deep, c, light, hot], title) {
  const d = dice(title);
  p.box(deep, 0, 0, 96, 96);
  for (let i = 0; i < 5; i++) p.oval([ink, c, light, hot, deep][i], 20 + d() * 56, 20 + d() * 56, 34 - i * 6);
  for (let i = 0; i < 4; i++) p.box(ink, 0, d() * 96, 96, 2 + d() * 5);
}
export const labelOf = title => STATIONS.find(s => s.songs.includes(title));
/** Paint the cover of a song, 96 x 96, on a canvas (sized here) or on a context */
export function sleeve(to, title) {
  if (to.getContext) to.width = to.height = SIZE;
  const g = to.getContext ? to.getContext('2d', { willReadFrequently: true }) : to,
    p = pen(g),
    K = LABEL[labelOf(title)?.id] || LABEL.deep;
  if (COVERS[title]) COVERS[title](p, K);
  else other(p, K, title);
  // the card it is printed on: a worn edge, light from above, the label's mark
  g.fillStyle = '#ffffff26';
  g.fillRect(0, 0, 96, 1);
  g.fillRect(0, 0, 1, 96);
  g.fillStyle = '#00000040';
  g.fillRect(0, 95, 96, 1);
  g.fillRect(94, 0, 2, 96);
  p.box(K[0], 4, 85, 7, 7);
  p.box(K[2], 5, 86, 5, 5);
  p.box(K[0], 7, 88, 1, 1);
  return to;
}
/** A plain dust jacket with a hole in the middle, for a record that is not won yet */
export function jacket(to, colour = '#8a7f98') {
  to.width = to.height = SIZE;
  const p = pen(to.getContext('2d', { willReadFrequently: true })),
    K = mix('#3a3148', colour, 0.14),
    d = dice(colour);
  p.fade(0, 0, 96, 96, [mix(K, '#ffffff', 0.08), K, mix(K, '#000000', 0.25)]);
  for (let i = 0; i < 60; i++) p.box(mix(K, '#000000', 0.2), d() * 96, d() * 96, 1 + d() * 3, 1);
  p.line(mix(K, '#ffffff', 0.18), 6, 94, 60, 60);
  p.oval(mix(K, '#000000', 0.45), 48, 48, 17);
  p.oval('#0c0913', 48, 48, 16);
  p.ring(mix('#0c0913', colour, 0.35), 48, 48, 12, 1);
  p.oval(mix('#0c0913', colour, 0.3), 48, 48, 3);
  p.box(mix(K, '#ffffff', 0.25), 0, 0, 96, 1);
  return to;
}
