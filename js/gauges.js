// Gauge clusters for the campaign: eight dashes drawn pixel by pixel. Names, prices and ownership are in career.js.
// A style bakes its face into a picture once, when fitted; after that only needles, digits and lamps are drawn, and only when one has moved.
import { GAUGES } from './career.js';

const RAD = Math.PI / 180,
  RED = '#ff4a3d',
  still = matchMedia('(prefers-reduced-motion: reduce)');
export const LIGHTS = { green: '#7dffa0', amber: '#ffb347', ice: '#8fd8ff', red: '#ff6a5a', white: '#fff4e2' };
const mix = (a, b, k) => {
  const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)),
    q = p(b);
  return (
    '#' +
    p(a)
      .map((v, i) =>
        Math.round(v + (q[i] - v) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

// ---------------------------------------------------------------- pixels. All of it draws on `g`, whole pixels only
let g = null;
const box = (x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x | 0, y | 0, w, h);
};
/** A box with its corners cut by n pixels */
function plate(x, y, w, h, n, c) {
  for (let i = 0; i < n; i++) {
    box(x + n - i, y + i, w - 2 * (n - i), 1, c);
    box(x + n - i, y + h - 1 - i, w - 2 * (n - i), 1, c);
  }
  box(x, y + n, w, h - 2 * n, c);
}
/** Everything between two radii, by default the whole way round. a0 and a1 in degrees, anticlockwise from the right */
function ring(cx, cy, r0, r1, c, a0 = -180, a1 = 180) {
  g.fillStyle = c;
  const R = Math.ceil(r1);
  for (let y = -R; y <= R; y++)
    for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y);
      if (d > r1 - 0.25 || d < r0) continue; // a shade less, or whole radii end in a lone pixel
      let a = Math.atan2(-y, x) / RAD;
      if (a < a0) a += 360;
      if (a <= a1) g.fillRect(cx + x, cy + y, 1, 1);
    }
}
const disc = (cx, cy, r, c) => ring(cx, cy, 0, r, c);
/** A spoke from radius r0 to r1 at an angle: needles and tick marks */
function spoke(cx, cy, r0, r1, a, c, t = 1) {
  const x = Math.cos(a * RAD),
    y = -Math.sin(a * RAD),
    o = t > 1 ? 0 : 0.5;
  g.fillStyle = c;
  for (let r = r0; r <= r1; r += 0.6) g.fillRect(Math.floor(cx + x * r + o), Math.floor(cy + y * r + o), t, t);
}
const TINY = {};
'0:75557 1:26227 2:71747 3:71717 4:55711 5:74717 6:74757 7:71111 8:75757 9:75717 A:25755 B:65656 C:34443 D:65556 E:74647 F:74644 G:34553 H:55755 I:72227 K:55655 L:44447 O:25552 P:65644 R:65655 S:34216 T:72222 U:55557 V:55552 X:55255 Y:55222 .:00002 /:11244 -:00700'
  .split(' ')
  .forEach(e => (TINY[e[0]] = [...e.slice(2)].map(Number)));
// the three letters that need more room: [width, rows]
const WIDE = { N: [4, 9, 13, 11, 9, 9], M: [5, 17, 27, 21, 17, 17], W: [5, 17, 17, 21, 27, 17] };
/** Letters three pixels wide. at: 0 from x, 1 centred on x, 2 ending at x */
function tiny(s, x, y, c, at = 0) {
  s = String(s);
  let all = -1;
  for (const ch of s) all += (WIDE[ch]?.[0] || 3) + 1;
  x = Math.round(x - (at * all) / 2);
  g.fillStyle = c;
  for (const ch of s) {
    const wide = WIDE[ch],
      m = wide || TINY[ch],
      w = wide ? wide[0] : 3;
    if (m)
      for (let r = 0; r < 5; r++)
        for (let i = 0; i < w; i++) if (m[r + (wide ? 1 : 0)] & (1 << (w - 1 - i))) g.fillRect(x + i, y + r, 1, 1);
    x += w + 1;
  }
}
const BOLD = {
  0: [30, 51, 51, 51, 51, 51, 51, 51, 30],
  1: [12, 28, 60, 12, 12, 12, 12, 12, 63],
  2: [30, 51, 3, 3, 6, 12, 24, 48, 63],
  3: [30, 51, 3, 3, 14, 3, 3, 51, 30],
  4: [6, 14, 30, 54, 54, 63, 6, 6, 6],
  5: [63, 48, 48, 62, 3, 3, 3, 51, 30],
  6: [30, 51, 48, 48, 62, 51, 51, 51, 30],
  7: [63, 3, 3, 6, 6, 12, 12, 24, 24],
  8: [30, 51, 51, 51, 30, 51, 51, 51, 30],
  9: [30, 51, 51, 51, 31, 3, 3, 51, 30],
  R: [62, 51, 51, 51, 62, 54, 51, 51, 51],
};
function bold(ch, x, y, c, k = 1) {
  const m = BOLD[ch];
  if (!m) return;
  g.fillStyle = c;
  for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) if (m[r] & (32 >> i)) g.fillRect(x + i * k, y + r * k, k, k);
}
// segments a to g, as bits 1 to 64
const SEG = { 0: 63, 1: 6, 2: 91, 3: 79, 4: 102, 5: 109, 6: 125, 7: 7, 8: 127, 9: 111, R: 80, 10: 0 };
/** One seven-segment digit w by h with bars t thick, leaning by `lean` pixels. off: the colour of the unlit bars */
function seg(ch, x, y, w, h, t, c, off, lean = 0) {
  const on = SEG[ch] || 0,
    mid = (h - t) >> 1;
  for (let i = 0; i < 7; i++) {
    const lit = on & (1 << i);
    if (!lit && !off) continue;
    g.fillStyle = lit ? c : off;
    if (i === 0 || i === 3 || i === 6) {
      const yy = i === 0 ? 0 : i === 3 ? h - t : mid;
      g.fillRect(x + 1 + Math.round(lean * (1 - yy / h)), y + yy, w - 2, t);
    } else {
      const top = i === 1 || i === 5,
        from = top ? 1 : mid + t - 1,
        to = top ? mid + 1 : h - 1,
        xx = i < 3 ? w - t : 0;
      if (!lean) g.fillRect(x + xx, y + from, t, to - from);
      else for (let r = from; r < to; r++) g.fillRect(x + xx + Math.round(lean * (1 - r / h)), y + r, t, 1);
    }
  }
}
/** Three digits, leading zeros left dark */
function segs(v, x, y, w, h, t, gap, c, off, lean) {
  const a = (v / 100) | 0,
    b = ((v / 10) | 0) % 10;
  seg(a || 10, x, y, w, h, t, c, off, lean);
  seg(a || b ? b : 10, x + w + gap, y, w, h, t, c, off, lean);
  seg(v % 10, x + 2 * (w + gap), y, w, h, t, c, off, lean);
}
/** Kanji from the page's own pixel font: drawn at twice its size and read back one dot in two, which is where its pixels are whole */
function sign(text, c) {
  const cv = document.createElement('canvas'),
    W = text.length * 16;
  cv.width = W * 2;
  cv.height = 32;
  const k = cv.getContext('2d', { willReadFrequently: true });
  k.font = '32px DotGothic16, monospace';
  k.fillText(text, 0, 28);
  const d = k.getImageData(0, 0, W * 2, 32).data;
  cv.width = W;
  cv.height = 16;
  k.fillStyle = c;
  for (let y = 0; y < 16; y++) for (let x = 0; x < W; x++) if (d[(y * 2 * W * 2 + x * 2) * 4 + 3] > 110) k.fillRect(x, y, 1, 1);
  return cv;
}
/** Marks round a dial: n steps between a0 and a1, a long one every `each` */
function marks(cx, cy, r0, r1, a0, a1, n, each, c, dim) {
  for (let i = 0; i <= n; i++) {
    const big = i % each === 0;
    spoke(cx, cy, big ? r0 : (r0 + r1) / 2 + 0.5, r1, a0 + ((a1 - a0) * i) / n, big ? c : dim);
  }
}
function numbers(cx, cy, r, a0, a1, list, c) {
  list.forEach((n, i) => {
    const a = (a0 + ((a1 - a0) * i) / (list.length - 1)) * RAD;
    tiny(n, cx + Math.cos(a) * r + 0.5, Math.round(cy - Math.sin(a) * r - 2), c, 1);
  });
}
const upTo = n => Array.from({ length: n + 1 }, (_, i) => i);
const at = (v, max, a0, a1) => a0 + (a1 - a0) * Math.min(1.02, Math.max(0, v / max));

// ---------------------------------------------------------------- the styles
// p: colours and dial limits for this car. v: what the needles and lamps show now. face() is baked once, live() is drawn over it.
//   v.rev needle in thousands; v.spd needle in km/h; v.kmh digits; v.gear; v.push boost 0 to 1; v.peak; v.nos 0 to 1 or -1; v.hot near the redline; v.red on it (blinks); v.busy in an event
const cream = '#f3e3c0';
const STYLES = {
  std: {
    // only for the shop's preview: on the road this one is the page's own #dash
    w: 132,
    h: 64,
    lit: '#8ff5dc',
    face() {},
    live(p, v) {
      for (let i = 0; i < 26; i++) {
        const h = (6 + i * 0.75) | 0;
        box(i * 5, 26 - h, 3, h, i / 26 < (v.rev / p.redline) * 0.925 ? (i > 21 ? '#ff6a5e' : i > 17 ? '#ffd27a' : '#8ff5dc') : '#26403f');
      }
      g.fillStyle = '#8ff5dc';
      g.font = '32px DotGothic16, monospace';
      g.textAlign = 'right';
      g.fillText(v.kmh, 100, 60);
      g.textAlign = 'left';
      g.font = '8px DotGothic16, monospace';
      g.fillText('km/h', 106, 60);
      bold(v.gear, 106, 39, '#ffd9a0', 1);
    },
  },
  taxi: {
    w: 124,
    h: 48,
    lit: '#ffb347',
    face(p) {
      plate(0, 0, 124, 48, 2, '#6d6078');
      plate(1, 1, 122, 46, 2, '#1c1524');
      box(3, 1, 118, 1, '#a497ac');
      box(4, 4, 116, 18, '#3b3150');
      box(5, 5, 114, 16, mix('#120d10', p.lit, 0.1));
      const x = k => 9 + Math.round((k / p.max) * 105);
      box(9, 18, 106, 1, p.dim);
      box(x(p.redline * 0.92), 17, 115 - x(p.redline * 0.92), 3, RED);
      for (let k = 0; k <= p.max * 2; k++) box(x(k / 2), k % 2 ? 16 : 14, 1, k % 2 ? 2 : 4, k % 2 ? p.dim : p.lit);
      for (let k = 0; k <= p.max; k++) tiny(k, x(k) + 0.5, 7, k >= p.redline * 0.92 ? RED : p.lit, 1);
      for (const [a, w] of [
        [4, 35],
        [42, 17],
        [62, 58],
      ]) {
        box(a, 25, w, 20, '#3b3150');
        box(a + 1, 26, w - 2, 18, '#100609');
      }
      p.free = sign('空車', '#ff5a48');
      p.hired = sign('賃走', '#7dffa0');
      tiny('KM', 109, 30, '#b3524a');
      tiny('/H', 110, 37, '#b3524a');
    },
    live(p, v) {
      box(8 + Math.round((Math.min(v.rev, p.max) / p.max) * 105), 5, 2, 16, v.red ? '#ffffff' : '#ff5a3c');
      g.drawImage(v.busy ? p.hired : p.free, 5, 27);
      bold(v.gear, 45, 26, '#7dffa0', 2);
      segs(v.kmh, 65, 27, 12, 16, 3, 3, v.red ? '#ff9a80' : '#ff3f30', '#35090c', 0);
    },
  },
  pods: {
    w: 132,
    h: 66,
    lit: '#f4efe2',
    drum: true, // painted figures, so no lamp test at start-up
    boost: true,
    face(p) {
      const pod = (x, y, r) => {
        disc(x, y, r, '#2a2433');
        ring(x, y, r - 1.6, r, '#e4dfec', 20, 200);
        ring(x, y, r - 1.6, r, '#85809a', 200, 380);
        disc(x, y, r - 3, '#0c0a11');
      };
      box(16, 46, 100, 12, '#16121d');
      pod(20, 40, 20);
      pod(112, 40, 20);
      pod(66, 32, 32);
      ring(66, 32, 26, 28.4, RED, at(p.max, p.max, 205, -25), at(p.redline * 0.92, p.max, 205, -25));
      marks(66, 32, 24, 28, 205, -25, p.max * 2, 2, p.lit, p.dim);
      numbers(66, 32, 20, 205, -25, upTo(p.max), p.lit);
      marks(20, 40, 14, 17, 220, -40, 18, 6, p.lit, p.dim);
      numbers(20, 40, 10.5, 220, -40, ['0', '6', '12', '18'], p.lit);
      ring(112, 40, 15, 17, RED, -40, 25);
      marks(112, 40, 14, 17, 220, -40, 10, 5, p.lit, p.dim);
      tiny('BOOST', 112.5, 48, p.dim, 1);
      // the counter, like an old odometer
      plate(44, 43, 44, 23, 2, '#a9a4b6');
      plate(45, 44, 42, 21, 2, '#1a1622');
      for (let i = 0; i < 3; i++) {
        box(47 + i * 13, 46, 12, 17, '#2c2734');
        box(47 + i * 13, 48, 12, 13, '#1d1924');
      }
    },
    live(p, v) {
      bold(v.gear, 63, 34, v.red ? RED : p.lit);
      const needle = '#ff6a2e';
      spoke(66, 32, -4, 27, at(v.rev, p.max, 205, -25), needle, 2);
      const s = String(v.kmh);
      for (let i = 0; i < s.length; i++) bold(s[i], 47 + (3 - s.length + i) * 13, 46, '#fffaf0', 2);
      spoke(20, 40, -2, 15, at(v.spd, 180, 220, -40), needle);
      if (v.peak >= 0) spoke(112, 40, 11, 16, at(v.peak, 1, 220, -40), '#ffd27a', 2);
      spoke(112, 40, -2, 15, at(v.push, 1, 220, -40), needle);
      box(65, 31, 3, 3, '#4a4358');
      box(19, 39, 3, 3, '#4a4358');
      box(111, 39, 3, 3, '#4a4358');
    },
  },
  vfd: {
    w: 132,
    h: 62,
    lit: '#6fe4ff',
    boost: true,
    nitro: true,
    face(p) {
      plate(0, 0, 132, 62, 7, '#4b4d72');
      plate(1, 1, 130, 60, 7, '#050912');
      for (let y = 3; y < 60; y += 2) box(8, y, 116, 1, '#070d18');
      p.off = mix('#050912', p.lit, 0.14);
      for (let k = 0; k <= p.max; k++) tiny(k, 10 + (k / p.max) * 110, 28, k >= p.redline * 0.92 ? RED : p.dim, 1);
      tiny('KM/H', 66, 52, p.dim);
      box(65, 33, 17, 17, p.dim);
      box(66, 34, 15, 15, '#050912');
      // the car from above, between two lit kerbs
      const c = mix(p.dim, p.lit, 0.35);
      plate(101, 38, 9, 17, 2, c);
      box(103, 42, 5, 3, '#050912');
      box(103, 50, 5, 2, '#050912');
      tiny('T', 92, 54, p.dim);
      tiny('N', 116, 54, p.dim);
    },
    live(p, v) {
      for (let i = 0; i < 37; i++) {
        const k = (i / 37) * p.max,
          hot = k >= p.redline * 0.92,
          h = 4 + Math.round(16 * Math.sin((i / 36) ** 1.3 * 1.45));
        box(
          10 + i * 3,
          26 - h,
          2,
          h,
          k < v.rev || (hot && v.red) ? (hot ? RED : k >= p.redline * 0.78 ? '#ffc45a' : p.lit) : hot ? '#3a1216' : p.off,
        );
      }
      segs(v.kmh, 10, 35, 14, 22, 3, 3, p.lit, p.off, 3);
      if (v.gear === 'R') bold('R', 70, 37, p.lit);
      else seg(v.gear, 69, 35, 9, 13, 2, p.lit, p.off);
      for (let i = 0; i < 6; i++) {
        const y = 48 - i * 3;
        box(90 + (i >> 1), y, 6 - (i >> 1), 2, v.push * 6 > i + 0.3 ? p.lit : p.off);
        box(115, y, 6 - (i >> 1), 2, v.nos * 6 > i + 0.1 ? '#ffc45a' : p.off);
      }
      if (v.peak > 0.05) box(90, 48 - Math.min(5, Math.floor(v.peak * 6)) * 3, 7, 2, '#ffffff');
    },
  },
  moon: {
    w: 124,
    h: 70,
    lit: '#e6f4ff',
    nitro: true,
    face(p) {
      const X = 62,
        Y = 58;
      ring(X, Y, 0, 58, '#cfc8dc', 0, 180);
      ring(X, Y, 0, 56, mix(p.lit, '#7a88a8', 0.45), 0, 180);
      ring(X, Y, 0, 54.5, mix(p.lit, '#a8b4cc', 0.25), 0, 180);
      ring(X, Y, 0, 52, p.lit, 0, 180);
      ring(X, Y, 48, 54.5, p.mark, 4, at(p.redline * 0.92, p.max, 176, 4));
      const ink = '#1b1830';
      marks(X, Y, 48, 54, 176, 4, p.max * 5, 5, ink, mix(p.lit, ink, 0.6));
      numbers(X, Y - 1, 42.5, 171, 9, upTo(p.max), ink);
      ring(X, Y, 0, 36, mix(p.lit, '#5a6684', 0.55), 0, 180);
      ring(X, Y, 0, 34.5, '#100d1a', 0, 180);
      plate(0, 56, 124, 14, 2, '#cfc8dc');
      plate(1, 57, 122, 12, 2, '#17121f');
      tiny('GEAR', 6, 61, p.dim);
      tiny('KM/H', 62.5, 61, p.dim, 1);
      if (p.nitro) tiny('N', 78, 61, p.dim);
    },
    live(p, v) {
      const a = at(v.rev, p.max, 176, 4);
      spoke(62, 58, 36, 53, a, v.hot ? '#1b1830' : p.mark, 2);
      segs(v.kmh, 40, 34, 13, 20, 3, 3, v.red ? '#ff8a7a' : p.lit, '#221d30', 0);
      bold(v.gear, 24, 59, p.lit);
      if (p.nitro) for (let i = 0; i < 9; i++) box(84 + i * 4, 60, 3, 7, v.nos * 9 > i + 0.05 ? '#ffb347' : '#2f2740');
    },
  },
  bay: {
    w: 128,
    h: 64,
    lit: '#ff9a3a',
    face(p) {
      box(30, 8, 68, 48, '#0d0b10');
      box(30, 7, 68, 1, '#4a4452');
      box(30, 56, 68, 1, '#2a2530');
      for (const x of [31, 96]) {
        disc(x, 32, 31.4, '#4a4452');
        disc(x, 32, 30.2, '#0d0b10');
      }
      ring(31, 32, 27, 29.2, RED, at(p.max, p.max, 225, -45), at(p.redline * 0.92, p.max, 225, -45));
      marks(31, 32, 25, 29, 225, -45, p.max * 2, 2, p.lit, p.dim);
      numbers(31, 32, 21.5, 225, -45, upTo(p.max), p.lit);
      marks(96, 32, 25, 29, 225, -45, 36, 6, p.lit, p.dim);
      numbers(96, 32, 21.5, 225, -45, ['0', '6', '12', '18', '24', '30', '36'], p.lit);
      tiny('RPM', 31.5, 51, p.dim, 1);
      tiny('KM/H', 96.5, 51, p.dim, 1);
    },
    live(p, v) {
      spoke(31, 32, 18, 29, at(v.rev, p.max, 225, -45), '#ff3a2e', 2);
      spoke(96, 32, 18, 29, at(v.spd, 360, 225, -45), '#ff3a2e', 2);
      bold(v.gear, 26, 24, v.red ? RED : p.hi, 2);
      segs(v.kmh, 81, 25, 9, 15, 2, 2, p.hi, null, 0);
    },
  },
  pit: {
    w: 134,
    h: 62,
    lit: '#b9c8a4',
    boost: true,
    nitro: true,
    lamps: true,
    face(p) {
      plate(0, 0, 134, 62, 4, '#5c5a68');
      plate(1, 1, 132, 60, 4, '#1b1a21');
      for (let y = 2; y < 60; y += 2) for (let x = 3 + ((y >> 1) % 2) * 2; x < 131; x += 4) box(x, y, 2, 1, '#26252e');
      for (let i = 0; i < 10; i++) box(11 + i * 11, 3, 9, 6, '#0b0a0f');
      box(6, 11, 122, 47, '#0b0a0f');
      p.ink = '#151b12';
      p.ghost = mix(p.lit, p.ink, 0.12);
      p.soft = mix(p.lit, p.ink, 0.6);
      box(7, 12, 120, 45, p.lit);
      box(7, 12, 120, 1, mix(p.lit, p.ink, 0.35));
      const x = k => 11 + Math.round((k / p.max) * 111);
      for (let k = 0; k <= p.max; k++) tiny(k, x(k) + 0.5, 23, p.soft, 1);
      box(7, 30, 120, 1, p.soft);
      box(56, 31, 1, 26, p.soft);
      box(78, 31, 1, 26, p.soft);
      tiny('BAR', 82, 34, p.soft);
      if (p.nitro) tiny('NOS', 82, 50, p.soft);
    },
    live(p, v) {
      for (let i = 0; i < 10; i++) {
        const k = 0.62 + i * 0.032,
          on = v.rev / p.redline > k || v.red;
        if (on) box(12 + i * 11, 4, 7, 4, v.red ? '#ff3a2e' : i < 4 ? '#5dff8a' : i < 7 ? '#ffc23a' : '#ff3a2e');
      }
      const n = Math.round((Math.min(v.rev, p.max) / p.max) * 37);
      for (let i = 0; i < 37; i++) box(11 + i * 3, 15, 2, 7, i < n ? p.ink : p.ghost);
      segs(v.kmh, 10, 33, 13, 22, 3, 2, p.ink, p.ghost, 0);
      if (v.gear === 'R') bold('R', 61, 35, p.ink, 2);
      else seg(v.gear, 60, 33, 15, 22, 4, p.ink, p.ghost);
      const b = v.push * 12 + 0.5;
      bold((b / 10) | 0, 98, 33, p.ink);
      box(106, 40, 2, 2, p.ink);
      bold((b | 0) % 10, 110, 33, p.ink);
      if (v.peak > 0.02) box(96, 44, Math.max(1, Math.round(v.peak * 28)), 2, p.soft);
      if (p.nitro) for (let i = 0; i < 7; i++) box(97 + i * 4, 49, 3, 6, v.nos * 7 > i + 0.05 ? p.ink : p.ghost);
    },
  },
  vu: {
    w: 134,
    h: 66,
    lit: '#ffdf9a',
    drum: true,
    face(p) {
      plate(0, 0, 134, 66, 2, '#2c140c');
      plate(1, 1, 132, 64, 2, '#6b371f');
      for (let i = 0; i < 60; i++) {
        // the grain of the wood
        const y = 2 + ((i * 7) % 62),
          x = 3 + ((i * 37) % 100);
        box(x, y, 12 + ((i * 13) % 18), 1, i % 3 ? '#5a2c18' : '#7d4527');
      }
      for (const x of [4, 69]) {
        box(x, 4, 61, 37, '#d9a85a');
        box(x, 40, 61, 1, '#8a6230');
        box(x + 1, 5, 59, 35, '#1c0f0a');
        for (let i = 0; i < 33; i++) box(x + 2, 6 + i, 57, 1, mix(p.lit, i < 4 ? '#c98a44' : '#fff6de', i < 4 ? 0.35 - i * 0.08 : i / 60));
        const cx = x + 30,
          cy = 58,
          ink = '#2b1a12';
        ring(cx, cy, 38, 39.2, ink, 55, 125);
      }
      const ink = '#2b1a12',
        hot = at(p.redline * 0.92, p.max, 125, 55);
      ring(34, 58, 37, 40, p.mark, 55, hot);
      ring(99, 58, 37, 40, p.mark, 55, at(270, 360, 125, 55));
      marks(34, 58, 38, 43, 125, 55, p.max, 1, ink, ink);
      marks(99, 58, 38, 43, 125, 55, 12, 2, ink, ink);
      const some = upTo(p.max).map(k => (k % 2 ? '' : k));
      numbers(34, 57, 46.5, 125, 55, some, ink);
      numbers(99, 57, 46.5, 125, 55, ['0', '', '12', '', '24', '', ''], ink);
      tiny('REVS', 34.5, 32, mix(ink, p.lit, 0.35), 1);
      tiny('KM/H', 99.5, 32, mix(ink, p.lit, 0.35), 1);
      // brass knobs and the two windows below
      for (const x of [14, 120]) {
        disc(x, 53, 8, '#7a5426');
        disc(x, 52, 7.3, '#d9a85a');
        disc(x, 52, 5, '#b98842');
        spoke(x, 52, 2, 6, x < 60 ? 130 : 60, '#4a2d12');
      }
      for (const [x, w] of [
        [30, 20],
        [56, 48],
      ]) {
        box(x, 43, w, 21, '#d9a85a');
        box(x + 1, 44, w - 2, 19, '#170a08');
      }
    },
    live(p, v) {
      spoke(34, 58, 21, 42, at(v.rev, p.max, 125, 55), '#1a0f0a');
      spoke(99, 58, 21, 42, at(v.spd, 360, 125, 55), '#1a0f0a');
      box(59, 8, 3, 3, v.hot ? '#ff2a20' : '#a8622e');
      bold(v.gear, 34, 45, v.red ? '#ff5a3c' : '#ffab4a', 2);
      const s = String(v.kmh);
      for (let i = 0; i < s.length; i++) bold(s[i], 59 + (3 - s.length + i) * 15, 45, '#ffab4a', 2);
    },
  },
};

// the boost gauge and the shift light, for any cluster without a place of its own for them
const POD = 30;
function podFace(p) {
  disc(15, 15, 14.6, '#5c5668');
  disc(15, 15, 13.4, '#0d0b10');
  ring(15, 15, 11, 12.6, RED, -45, 10);
  marks(15, 15, 9.5, 12.4, 225, -45, 8, 2, p.lit, p.dim);
  tiny('BST', 15.5, 22, p.dim, 1);
}
function podLive(v) {
  if (v.peak >= 0) spoke(15, 15, 8, 12, at(v.peak, 1, 225, -45), '#ffd27a', 2);
  spoke(15, 15, -2, 11, at(v.push, 1, 225, -45), '#ff6a4a');
  box(14, 14, 3, 3, '#4a4358');
}

// ---------------------------------------------------------------- one cluster on one canvas
const FRAME = 1 / 30,
  SEEN = 13;
export class Cluster {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.base = document.createElement('canvas');
    this.seen = new Int32Array(SEEN);
    this.next = new Int32Array(SEEN);
    this.v = { rev: 0, spd: 0, kmh: 0, gear: 1, push: 0, peak: -1, nos: -1, hot: false, red: false, busy: false };
    this.rv = this.sv = 0; // needle speeds
    this.boot = 9;
    this.wait = this.held = this.over = this.top = 0;
    this.shown = false;
    this.draws = 0;
  }
  /** fit: { cluster, light, shift, boost } from the career, or nothing. spec: the car. below: extras under the cluster, not beside it */
  fit(fit, spec, below = false, preview = false) {
    const id = fit?.cluster || 'std',
      st = STYLES[id],
      only = id === 'std' && !preview, // the page draws the standard one: only the extras are ours
      lit = id === 'std' ? st.lit : LIGHTS[fit?.light] || st.lit;
    this.id = id;
    this.st = only ? null : st;
    this.fitted = fit || null;
    const pod = !!fit?.boost && !st.boost,
      lamp = !!fit?.shift && !st.lamps,
      col = pod ? POD : lamp ? 12 : 0,
      row = below && col && !only,
      w = only ? 0 : st.w,
      h = only ? 0 : st.h,
      W = row ? Math.max(w, col) : w + col + (w && col ? 4 : 0),
      H = row ? h + 3 + (pod ? POD : 12) : Math.max(h, (pod ? POD : 0) + (lamp ? 14 : 0));
    this.pod = pod;
    this.lamp = lamp;
    this.peaks = !!fit?.boost;
    this.W = W;
    this.H = H;
    this.p = { lit, dim: mix(lit, '#0c0a11', 0.55), hi: mix(lit, '#ffffff', 0.35), redline: spec.redline / 1000, nitro: spec.nitro > 0 };
    // marks that have to stand out from a lit face
    this.p.mark = fit?.light === 'red' ? '#6e0d1a' : '#e2333a';
    this.p.max = Math.ceil(this.p.redline + 0.5);
    this.turbo = spec.turbo;
    // where each piece stands
    this.x = row ? W - w : W - w;
    this.y = row ? 0 : H - h;
    this.px = row ? W - POD : 0;
    this.py = row ? H - POD : H - POD;
    this.lx = row ? W - (pod ? POD + 14 : 12) : pod ? 9 : 0;
    this.ly = row ? h + 3 : pod ? H - POD - 14 : H - Math.max(h, 12);
    this.canvas.width = this.base.width = Math.max(1, W);
    this.canvas.height = this.base.height = Math.max(1, H);
    if (!W) return;
    g = this.base.getContext('2d');
    if (!only) {
      g.setTransform(1, 0, 0, 1, this.x, this.y);
      st.face(this.p);
    }
    if (pod) {
      g.setTransform(1, 0, 0, 1, this.px, this.py);
      podFace(this.p);
    }
    this.shown = false;
  }
  /** Run the needles to the top and back */
  sweep(wait = 0) {
    if (!still.matches) this.boot = -wait;
  }
  /** Straight to the numbers, no inertia */
  settle() {
    this.snap = true;
  }
  /** c: { kmh, rpm, gear, boost 0 to 1, nitro 0 to 1 or null, busy }. Returns true when it drew. */
  tick(dt, c) {
    if (!this.W) return false;
    this.wait += dt;
    if (this.wait < FRAME - 0.004) return false;
    const v = this.v,
      p = this.p,
      t = Math.min(0.05, this.wait);
    if (this.wait > 0.4) this.snap = true;
    this.wait = 0;
    const share = c.rpm / 1000 / p.redline;
    // on the redline: blinks for a second, then stays lit
    this.over = share > 0.965 ? this.over + t : 0;
    v.hot = share > 0.9;
    v.red = this.over > 0 && (still.matches || this.over > 1.2 || (this.over * 5) % 1 < 0.6);
    v.kmh = Math.min(999, Math.round(c.kmh));
    v.gear = c.gear;
    v.busy = c.busy;
    v.nos = c.nitro == null ? -1 : c.nitro;
    const push = c.boost * this.turbo;
    this.held = push >= this.top ? 3 : this.held - t;
    if (push > this.top) this.top = push;
    else if (this.held < 0) this.top = Math.max(push, this.top - t * 0.6);
    v.peak = this.peaks ? this.top : -1;
    v.push += (push - v.push) * (this.snap ? 1 : 1 - Math.exp(-t * 11));
    // needles have weight: a stiff spring, damped enough to pass the mark only a little
    let rev = c.rpm / 1000,
      spd = c.kmh;
    if (this.boot < 1.7) {
      this.boot += t;
      const k = this.boot < 0.75 ? Math.max(0, this.boot) / 0.75 : Math.max(0, 1.6 - this.boot) / 0.85,
        e = k * k * (3 - 2 * k);
      if (this.boot < 1.6) {
        rev += (p.max - rev) * e;
        spd += (360 - spd) * e;
        v.push += (1 - v.push) * e;
        if (this.boot > 0 && this.boot < 0.75 && c.kmh < 30 && this.st && !this.st.drum) v.kmh = 888;
        v.hot ||= e > 0.9;
      }
    }
    if (this.snap) {
      v.rev = rev;
      v.spd = spd;
      this.rv = this.sv = 0;
      this.snap = false;
    } else
      for (let i = 0; i < 2; i++) {
        const h = t / 2;
        this.rv += ((rev - v.rev) * 900 - this.rv * 44) * h;
        v.rev += this.rv * h;
        this.sv += ((spd - v.spd) * 500 - this.sv * 36) * h;
        v.spd += this.sv * h;
      }
    const n = this.next;
    n[0] = v.rev * 26;
    n[1] = this.id === 'pods' ? Math.min(190, v.spd) : this.id === 'bay' || this.id === 'vu' ? v.spd : 0;
    n[2] = v.kmh;
    n[3] = v.gear === 'R' ? 0 : v.gear;
    n[4] = v.push * 40;
    n[5] = v.peak * 40;
    n[6] = v.nos * 36;
    n[7] = v.hot;
    n[8] = v.red;
    n[9] = v.busy;
    let same = this.shown;
    for (let i = 0; same && i < SEEN; i++) same = n[i] === this.seen[i];
    if (same) return false;
    this.seen.set(n);
    this.draw();
    return true;
  }
  draw() {
    const v = this.v;
    g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    g.drawImage(this.base, 0, 0);
    if (this.st) {
      g.setTransform(1, 0, 0, 1, this.x, this.y);
      this.st.live(this.p, v);
    }
    if (this.pod) {
      g.setTransform(1, 0, 0, 1, this.px, this.py);
      podLive(v);
    }
    if (this.lamp) {
      g.setTransform(1, 0, 0, 1, this.lx, this.ly);
      plate(0, 0, 12, 12, 2, '#5c5668');
      plate(1, 1, 10, 10, 2, '#0d0b10');
      plate(3, 3, 6, 6, 1, v.red ? RED : v.hot ? '#ffb347' : '#3a2a22');
      if (v.hot) box(4, 4, 2, 2, '#fff4e2');
    }
    this.shown = true;
    this.draws++;
  }
}

/** Pixels of the page per pixel of the cluster, always a whole number of the screen's own */
function scaleFor(want) {
  const d = devicePixelRatio || 1;
  return Math.max(1, Math.round(want * d)) / d;
}

// ---------------------------------------------------------------- on the road
export function createGauges({ dash, stage, career, sfx }) {
  const canvas = document.createElement('canvas');
  canvas.id = 'gauge';
  canvas.setAttribute('aria-hidden', 'true');
  dash.prepend(canvas);
  const one = new Cluster(canvas),
    io = { kmh: 0, rpm: 0, gear: 1, boost: 0, nitro: null, busy: false },
    small = matchMedia('(hover: none)'),
    tall = matchMedia('(hover: none) and (max-width: 560px)');
  let fitted,
    spec = null,
    mode = '',
    sized = true,
    armed = true,
    rings = 0,
    next = 0;
  const resize = () => (sized = true);
  addEventListener('resize', resize);
  const refit = () => {
    one.fit(fitted, spec, tall.matches);
    let k = scaleFor(tall.matches ? 1.35 : small.matches ? 1.5 : 2);
    if (tall.matches && one.W * k > innerWidth - 176) k = 1; // the map has the other side
    canvas.style.width = one.W * k + 'px';
    canvas.style.height = one.H * k + 'px';
    canvas.hidden = !one.W;
    stage.classList.toggle('gauged', !!one.st);
    stage.classList.toggle('gauged-n2o', !!one.st?.nitro);
    stage.classList.toggle('gauge-side', !one.st && one.W > 0);
    stage.style.setProperty('--gauge-w', one.W * k + 'px');
    stage.style.setProperty('--gauge-h', (one.st ? one.H * k : 0) + 'px');
    one.settle();
  };
  /** Casual mode and the title: the standard cluster, nothing else */
  const off = () => {
    if (!spec) return;
    spec = null;
    fitted = undefined;
    mode = '';
    one.W = 0;
    canvas.hidden = true;
    stage.classList.remove('gauged', 'gauged-n2o', 'gauge-side');
  };
  canvas.hidden = true;
  return {
    one,
    off,
    /** Every frame of the campaign. b: the car's body, now: 'grid', 'run', 'roam'..., live: driving and not in a menu */
    tick(dt, b, now, live) {
      if (!live) {
        if (now === 'show') mode = now;
        return;
      }
      const f = career().car?.gauge;
      if (sized || f !== fitted || b.spec !== spec) {
        const same = one.id === (f?.cluster || 'std') && fitted === f && !sized && spec?.redline === b.spec.redline;
        if (!same || spec.nitro > 0 !== b.spec.nitro > 0 || spec.turbo !== b.spec.turbo) {
          fitted = f;
          spec = b.spec;
          sized = false;
          refit();
        }
        spec = b.spec;
      }
      if (now !== mode) {
        // a drive begins: from the title or the garage, or on the grid
        if (f?.sweep && (now === 'grid' || mode === '' || mode === 'show')) one.sweep(0.4); // the picture is still fading in
        mode = now;
      }
      if (f?.chime) chime(dt, b.speed * 3.6);
      if (!one.W) return;
      io.kmh = b.speed * 3.6;
      io.rpm = b.rpm;
      io.gear = b.rev ? 'R' : b.gear;
      io.boost = b.boost;
      io.nitro = b.spec.nitro ? b.nitro / b.spec.nitro : null;
      io.busy = now !== 'roam';
      one.tick(dt, io);
    },
  };
  function chime(dt, kmh) {
    if (kmh < 95) {
      armed = true;
      rings = 0;
    } else if (kmh > 105 && armed) {
      armed = false;
      rings = 3;
      next = 0;
    }
    if (rings && (next -= dt) <= 0) {
      rings--;
      next = 1.1;
      sfx('chime');
    }
  }
}

// ---------------------------------------------------------------- in the garage
/** The cluster on the bench: it idles, runs up through the gears and settles again. Stops by itself when it leaves the page. */
export function createBench() {
  const canvas = document.createElement('canvas'),
    el = document.createElement('div');
  el.className = 'gg-bench';
  canvas.setAttribute('role', 'img');
  el.append(canvas);
  const one = new Cluster(canvas),
    io = { kmh: 0, rpm: 900, gear: 1, boost: 0, nitro: null, busy: false };
  let spec = null,
    going = false,
    last = 0,
    t = 0,
    shift = 0,
    key = '';
  const run = now => {
    if (!el.isConnected) {
      going = false;
      return;
    }
    requestAnimationFrame(run);
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    step(dt);
  };
  function step(dt) {
    const top = spec.gears;
    if (still.matches) {
      Object.assign(io, { kmh: 96, gear: 3, rpm: spec.redline * 0.6, boost: 0.7, nitro: spec.nitro ? 0.7 : null });
      one.settle();
      one.tick(1, io);
      return;
    }
    t += dt;
    const c = t % 13;
    let gas = 0;
    if (c < 1.2) {
      io.kmh = 0;
      io.gear = 1;
      io.rpm += (900 - io.rpm) * Math.min(1, dt * 6);
    } else if (c < 9) {
      gas = shift > 0 ? 0 : 1;
      if (shift > 0) shift -= dt;
      else io.kmh = Math.min(top[2] * 3.6, io.kmh + (dt * 78) / (1 + io.kmh / 90));
      const lim = top[io.gear - 1] * 3.6;
      if (io.kmh > lim * 0.98 && io.gear < 3) {
        io.gear++;
        shift = 0.22;
      }
      io.rpm += (Math.max(950, spec.redline * (io.kmh / (top[io.gear - 1] * 3.6))) - io.rpm) * Math.min(1, dt * 12);
    } else {
      io.kmh = Math.max(0, io.kmh - dt * 48);
      while (io.gear > 1 && io.kmh < top[io.gear - 2] * 2.2) io.gear--;
      io.rpm += (Math.max(900, spec.redline * (io.kmh / (top[io.gear - 1] * 3.6))) - io.rpm) * Math.min(1, dt * 9);
    }
    io.boost += (gas - io.boost) * (1 - Math.exp(-dt * (gas ? 2.1 : 5)));
    io.nitro = spec.nitro ? 1 - 0.8 * Math.max(0, Math.min(1, (c - 5) / 4)) : null;
    io.busy = c > 1.2;
    one.tick(dt, io);
  }
  return {
    el,
    one,
    io,
    step,
    show(fit, car) {
      const k = JSON.stringify([fit, car.redline, car.turbo, car.nitro]);
      spec = car;
      if (k !== key) {
        key = k;
        one.fit(fit, car, false, true);
        // as large as the panel has room for
        const d = devicePixelRatio || 1,
          phone = innerHeight < 480 || innerWidth <= 620,
          s = Math.max(1, Math.floor(Math.min(phone ? 1.5 : 3, (phone ? Math.min(innerWidth - 40, 300) : 430) / one.W) * d) / d);
        canvas.style.width = one.W * s + 'px';
        canvas.style.height = one.H * s + 'px';
        canvas.setAttribute('aria-label', 'Preview: ' + GAUGES[one.id].name);
        one.settle();
        if (fit?.sweep) one.sweep();
        if (still.matches) step(0);
      }
      if (!going) {
        going = true;
        last = performance.now();
        requestAnimationFrame(run);
      }
    },
  };
}
