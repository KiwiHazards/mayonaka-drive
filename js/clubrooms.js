// The pictures of House mode's screens: the six rooms, the door, the people behind the decks, flyers, a street in every colour and the
// light shows in small. Each is painted once and kept; what moves is a strip of pictures that club.css pushes along. Pen: js/sleeves.js.
import { TINTS, floorOf } from './clubnights.js';
import { FACE_H, FACE_W } from './faces.js';
import { dice, mix, pen, rgb, sleeve } from './sleeves.js';
import { paint } from './taxi-faces.js';

const { PI, sin, cos, round, hypot, max, min, floor, abs, atan2 } = Math,
  make = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d', { willReadFrequently: true }); // the first call decides, and dots are read back
    return c;
  },
  made = new Map();
/** What was painted before under that name, or paint it now */
const keep = (key, fn) => {
  if (!made.has(key)) {
    const c = fn();
    c.setAttribute('aria-hidden', 'true');
    made.set(key, c);
  }
  return made.get(key);
};
/** A second canvas with the same picture: one canvas can only hang in one place */
export const copy = c => {
  const k = make(c.width, c.height);
  k.getContext('2d').drawImage(c, 0, 0);
  k.setAttribute('aria-hidden', 'true');
  return k;
};
export const cover = title => copy(keep('sleeve ' + title, () => sleeve(make(96, 96), title)));

/** n pictures one under the other. still: what does not move; live: painted over it, f is the number of the picture */
function strip(w, h, n, still, live) {
  const all = make(w, h * n),
    back = make(w, h),
    one = make(w, h),
    g = all.getContext('2d'),
    o = one.getContext('2d');
  still(pen(back.getContext('2d')), w, h);
  for (let f = 0; f < n; f++) {
    o.drawImage(back, 0, 0);
    live?.(pen(o), w, h, f);
    g.drawImage(one, 0, f * h);
  }
  return all;
}

// ---------------------------------------------------------------- who and what stands in a room
/** Somebody dancing, seen against the light. arms: 0 down, 1 one up, 2 both up */
function dancer(p, x, foot, H, body, rim, f, arms, turn) {
  const up = (f + turn) % 2 ? H * 0.035 : 0,
    y = foot - up,
    t = max(1, round(H * 0.07)),
    w = H * 0.1,
    lean = [-1, 0, 1, 0][(f + turn) % 4] * H * 0.03;
  p.poly(body, [[x - w, y - H * 0.5], [x + w, y - H * 0.5], [x + w * 1.1, foot], [x + w * 0.3, foot], [x, y - H * 0.36], [x - w * 0.3, foot], [x - w * 1.1, foot]]); // prettier-ignore
  p.poly(body, [[x - w * 1.25 + lean, y - H * 0.82], [x + w * 1.25 + lean, y - H * 0.82], [x + w, y - H * 0.44], [x - w, y - H * 0.44]]); // prettier-ignore
  p.oval(body, x + lean * 1.5, y - H * 0.91, H * 0.075, H * 0.09);
  const arm = (d, high) => {
    const sx = x + lean + d * w * 1.1,
      sy = y - H * 0.78;
    if (high) {
      const ex = sx + d * H * 0.07,
        ey = sy - H * 0.14;
      p.line(body, sx, sy, ex, ey, t);
      p.line(body, ex, ey, ex - d * H * 0.02 + lean, ey - H * 0.18 - up, t);
    } else {
      p.line(body, sx, sy, sx + d * H * 0.06, sy + H * 0.17, t);
      p.line(body, sx + d * H * 0.06, sy + H * 0.17, sx + d * H * 0.02 - lean, sy + H * 0.28, t);
    }
  };
  arm(-1, arms > 0);
  arm(1, arms > 1);
  p.box(rim, x - w * 1.25 + lean, y - H * 0.8, 1, H * 0.3);
  p.box(rim, x + lean * 1.5 - H * 0.07, y - H * 0.95, 1, H * 0.08);
}
function crowd(p, x0, x1, foot, H, gap, f, body, rim, high, seed) {
  const d = dice(seed);
  for (let x = x0; x < x1; x += gap * (0.75 + d() * 0.6)) {
    const a = d(),
      t = floor(d() * 4),
      h = H * (0.9 + d() * 0.2);
    dancer(p, x, foot, h, body, rim, f, a < high ? 2 : a < high * 1.7 ? 1 : 0, t);
  }
}
/** The decks with somebody behind them */
function booth(p, x, foot, H, c, f, hair) {
  const top = foot - H * 0.46,
    W = H * 0.72,
    nod = f % 2 ? H * 0.03 : 0,
    dark = '#0b0913';
  p.glow(c, x, foot - H * 0.75, H * 0.9, 0.5);
  p.poly(mix(dark, c, 0.16), [[x - H * 0.16, foot - H * 0.8 + nod / 2], [x + H * 0.16, foot - H * 0.8 + nod / 2], [x + H * 0.2, top], [x - H * 0.2, top]]); // prettier-ignore
  p.oval('#d9a888', x, foot - H * 0.91 + nod, H * 0.075, H * 0.095);
  p.oval(hair, x, foot - H * 0.955 + nod, H * 0.09, H * 0.065);
  p.box(c, x - H * 0.11, foot - H * 0.95 + nod, max(1, H * 0.045), H * 0.08);
  p.box(c, x + H * 0.07, foot - H * 0.95 + nod, max(1, H * 0.045), H * 0.08);
  p.line(mix(dark, c, 0.2), x - H * 0.17, foot - H * 0.74, x - H * 0.3, top, max(1, round(H * 0.06)));
  p.line(mix(dark, c, 0.2), x + H * 0.17, foot - H * 0.74, x + H * 0.26, top, max(1, round(H * 0.06)));
  p.box(mix(dark, c, 0.5), x - W, top, W * 2, max(1, H * 0.05));
  p.box(dark, x - W * 0.94, top + H * 0.05, W * 1.88, H * 0.44);
  for (const d of [-1, 1]) {
    p.oval('#1d1830', x + d * W * 0.6, top - H * 0.01, W * 0.3, H * 0.045);
    p.box(c, x + d * W * 0.6 - 1, top - H * 0.02, 2, 1);
  }
  const k = max(1, round(H / 22)),
    d = dice('led' + f);
  for (let i = -4; i <= 4; i++) {
    const n = 1 + floor(d() * 4);
    for (let j = 0; j < n; j++) p.box(j > 2 ? '#ffffff' : c, x + i * W * 0.17 - k / 2, foot - H * 0.08 - j * k * 2, max(1, k * 1.5), k);
  }
}
function speaker(p, x, foot, w, h, c, n = 2) {
  p.box('#08070e', x, foot - h, w, h);
  p.box(mix('#08070e', c, 0.35), x, foot - h, 1, h);
  p.box(mix('#08070e', c, 0.25), x, foot - h, w, 1);
  for (let i = 0; i < n; i++) {
    const r = min(w * 0.38, (h / n) * 0.4),
      y = foot - h + (h / n) * (i + 0.5);
    p.oval('#1a1726', x + w / 2, y, r);
    p.ring(mix('#1a1726', c, 0.4), x + w / 2, y, r, 1);
    p.oval('#05040a', x + w / 2, y, r * 0.4);
  }
}
/** A beam of light from above or below. Dots, so that what is behind it stays */
function beam(p, c, x, y, tx, ty, w, a = 0.25) {
  const { g } = p;
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a;
  p.poly(c, [[x - 1, y], [x + 1, y], [tx + w, ty], [tx - w, ty]]); // prettier-ignore
  g.restore();
}
function laser(p, c, x0, y0, x1, y1) {
  p.g.save();
  p.g.globalCompositeOperation = 'lighter';
  p.g.globalAlpha = 0.55;
  p.line(c, x0, y0, x1, y1);
  p.g.restore();
}
function tiles(p, w, h, y, n, f, colours, dark) {
  const rows = 3;
  for (let j = 0; j < rows; j++) {
    const a = y + ((h - y) * j) / rows,
      b = y + ((h - y) * (j + 1)) / rows,
      at = (i, t) => w / 2 + ((i - n / 2) * (w * (1 + t * 0.9))) / n;
    for (let i = 0; i < n; i++) {
      const on = (i * 3 + j * 5 + f * 2) % 7 < 2,
        c = on ? colours[(i + j + (f >> 1)) % colours.length] : dark,
        t0 = j / rows,
        t1 = (j + 1) / rows;
      p.poly(mix(c, '#000000', on ? 0.1 : (i + j) % 2 ? 0.25 : 0), [[at(i, t0), a], [at(i + 1, t0) - 1, a], [at(i + 1, t1) - 1, b - 1], [at(i, t1), b - 1]]); // prettier-ignore
    }
  }
}

/** The rooms. back: the room itself; live: lights and people */
const ROOMS = {
  deep: {
    back(p, w, h) {
      p.fade(0, 0, w, h, ['#040a18', '#0c2240', '#123a66', '#0a1e38']);
      for (let x = h * 0.3; x < w; x += h * 1.15) {
        p.box('#071226', x, 0, h * 0.22, h);
        p.box('#1d4a78', x, 0, 1, h);
      }
      for (let i = 0; i < 3; i++) p.box(['#08162c', '#1b4470', '#08162c'][i], 0, h * (0.05 + i * 0.05), w, max(1, h * 0.05)); // pipes
      for (let x = 6; x < w; x += h * 0.7) p.box('#2e6ca0', x, h * 0.08, max(1, h * 0.05), h * 0.09);
      p.box('#5fc8ff', w * 0.3, h * 0.2, w * 0.4, max(1, h * 0.03));
      p.glow('#5fc8ff', w * 0.5, h * 0.2, h * 1.3, 0.55);
      // the coat check
      p.box('#04080f', w * 0.03, h * 0.3, h * 1.05, h * 0.6);
      p.box('#ffcf9a', w * 0.03 + 1, h * 0.31, h * 1.05 - 2, h * 0.36);
      ['#123a66', '#8a3030', '#26324a', '#d0a070', '#1c5a80'].forEach((c, i) => p.poly(c, [[w * 0.03 + h * (0.15 + i * 0.19), h * 0.33], [w * 0.03 + h * (0.24 + i * 0.19), h * 0.66], [w * 0.03 + h * (0.06 + i * 0.19), h * 0.66]])); // prettier-ignore
      p.glow('#ffb070', w * 0.03 + h * 0.5, h * 0.5, h * 0.9, 0.35);
      speaker(p, w * 0.72, h * 0.88, h * 0.36, h * 0.62, '#5fc8ff', 2);
      speaker(p, w * 0.95, h * 0.88, h * 0.36, h * 0.62, '#5fc8ff', 2);
    },
    live(p, w, h, f) {
      tiles(p, w, h, h * 0.82, floor(w / (h * 0.3)), f, ['#5fc8ff', '#2a7ad0', '#a8e4ff'], '#0a1a34');
      booth(p, w * 0.855, h * 0.88, h * 0.62, '#5fc8ff', f, '#14111c');
      crowd(p, w * 0.24, w * 0.7, h * 0.93, h * 0.5, h * 0.27, f, '#0b1c38', '#3a8ac8', 0.2, 'd1');
      crowd(p, w * 0.1, w * 0.74, h * 1.06, h * 0.62, h * 0.42, f, '#040814', '#7fd4ff', 0.25, 'd2');
    },
  },
  alley: {
    back(p, w, h) {
      p.fade(0, 0, w, h, ['#140c04', '#3a2608', '#5a3c0c', '#241604']);
      for (let j = 0; j < h * 0.84; j += 4)
        for (let i = (j / 4) % 2 ? 0 : 4; i < w; i += 8) p.box((i * 7 + j * 3) % 5 ? '#4a300a' : '#5e3e10', i, j, 7, 3);
      // a shutter, half down, with light under it
      const sx = w * 0.42,
        sw = h * 0.95;
      p.box('#fff0b8', sx, h * 0.16, sw, h * 0.7);
      for (let y = h * 0.14; y < h * 0.56; y += max(2, h * 0.06)) (p.box('#8a7040', sx, y, sw, h * 0.06), p.box('#4a3818', sx, y, sw, 1)); // prettier-ignore
      p.box('#ffd84a', sx, h * 0.55, sw, max(1, h * 0.03));
      p.glow('#ffd070', sx + sw / 2, h * 0.75, h * 0.9, 0.6);
      const machine = (x, c) => {
        const mw = h * 0.42,
          mh = h * 0.68,
          y = h * 0.2;
        p.box(mix(c, '#000000', 0.35), x, y, mw, mh);
        p.box(c, x + 1, y + 1, mw - 2, mh - 2);
        p.box('#fffbe8', x + mw * 0.1, y + mh * 0.07, mw * 0.8, mh * 0.55);
        const k = ['#e04040', '#3a9ad0', '#3ab060', '#e0a020', '#8a4ac0'],
          n = max(3, floor(mw / 5));
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < n; i++)
            p.box(
              k[(i * 2 + j) % 5],
              x + mw * 0.14 + (i * mw * 0.74) / n,
              y + mh * (0.1 + j * 0.18),
              max(1, (mw * 0.74) / n - 1),
              mh * 0.12,
            );
        p.box('#1a1206', x + mw * 0.15, y + mh * 0.78, mw * 0.5, mh * 0.1);
        p.glow(mix(c, '#fff0c0', 0.6), x + mw / 2, y + mh * 0.4, h * 0.75, 0.5);
      };
      machine(w * 0.03, '#d8402e');
      machine(w * 0.03 + h * 0.47, '#e8e2d0');
      machine(w * 0.03 + h * 0.94, '#2e7ad0');
      for (let i = 0; i < 7; i++) {
        // paper lanterns on a wire
        const x = w * 0.3 + (i * w * 0.66) / 6,
          y = h * 0.07 + sin(i * 1.9) * h * 0.02;
        p.oval('#ff8a2e', x, y, h * 0.045, h * 0.06);
        p.glow('#ffb040', x, y, h * 0.24, 0.5);
      }
      p.fade(0, round(h * 0.84), w, h - round(h * 0.84), ['#6a4a10', '#1c1204']);
      p.oval('#ffd84a', w * 0.55, h * 0.95, h * 0.5, h * 0.03);
      speaker(p, w * 0.73, h * 0.86, h * 0.3, h * 0.42, '#ffd84a', 1);
      speaker(p, w * 0.955, h * 0.86, h * 0.3, h * 0.42, '#ffd84a', 1);
    },
    live(p, w, h, f) {
      booth(p, w * 0.86, h * 0.88, h * 0.62, '#ffd84a', f, '#3a2014');
      crowd(p, w * 0.27, w * 0.7, h * 0.95, h * 0.54, h * 0.33, f, '#2a1a06', '#ffd84a', 0.25, 'a1');
      crowd(p, w * 0.05, w * 0.74, h * 1.08, h * 0.62, h * 0.5, f, '#0e0803', '#ffe890', 0.2, 'a2');
    },
  },
  disco: {
    back(p, w, h) {
      p.fade(0, 0, w, h, ['#2a0624', '#5e1450', '#8a2474', '#3a0c34']);
      for (let x = 0; x < w; x += max(3, h * 0.13)) {
        // curtains
        p.box('#4a0e40', x, 0, max(1, h * 0.05), h * 0.84);
        p.box('#a83a8c', x + h * 0.06, 0, 1, h * 0.84);
      }
      for (let i = 0; i < w / (h * 0.5); i++) p.poly('#c04a9c', [[i * h * 0.5, 0], [(i + 1) * h * 0.5, 0], [(i + 0.5) * h * 0.5, h * 0.16]]); // prettier-ignore
      p.glow('#ff8fe0', w * 0.48, h * 0.3, h * 1.4, 0.5);
      // palms in neon
      for (const [x, k] of [
        [w * 0.07, 1],
        [w * 0.17, -1],
      ]) {
        // prettier-ignore
        p.line('#59ffd0', x, h * 0.8, x + k * h * 0.05, h * 0.36, max(1, round(h * 0.03)));
        for (const a of [-2.7, -2.2, -1.5, -0.9, -0.4])
          p.line(
            '#59ffd0',
            x + k * h * 0.05,
            h * 0.36,
            x + k * h * 0.05 + cos(a) * h * 0.2,
            h * 0.38 + sin(a) * h * 0.13,
            max(1, round(h * 0.03)),
          );
        p.glow('#40ffd0', x, h * 0.45, h * 0.5, 0.4);
      }
      speaker(p, w * 0.73, h * 0.86, h * 0.3, h * 0.56, '#ff8fe0', 2);
      speaker(p, w * 0.95, h * 0.86, h * 0.3, h * 0.56, '#ff8fe0', 2);
    },
    live(p, w, h, f) {
      const bx = w * 0.48,
        by = h * 0.26,
        r = h * 0.17,
        d = dice('spots');
      for (let i = 0; i < w / 5; i++) {
        const x = (d() * w + f * 3 * (d() > 0.5 ? 1 : 1)) % w,
          s = max(1, h * 0.025);
        p.box(mix('#ff8fe0', '#ffffff', d() * 0.8), x, d() * h * 0.82, s * 1.6, s);
      }
      for (const [c, x, w2] of [['#ff8fe0', 0.28, 0.1], ['#8fe8ff', 0.48, 0.08], ['#ffd0f4', 0.66, 0.1]]) beam(p, c, bx, by, w * x + [0, 4, 8, 4][f] * (h / 40), h * 0.9, h * w2 * 2.6, 0.13); // prettier-ignore
      p.box('#ffe9fa', bx - 0.5, 0, 1, by);
      for (let y = -r; y < r; y += max(2, h * 0.045)) {
        const q = Math.sqrt(max(0, r * r - y * y));
        for (let x = -q; x < q; x += max(2, h * 0.045)) {
          const v =
            0.8 - hypot(x + r * 0.4, y + r * 0.4) / (r * 1.7) + (((floor(x * 3) * 7 + floor(y * 5) * 3 + f * 5) % 9) + 9) * 0.03 - 0.25;
          p.box(mix('#4a1a4a', '#ffffff', max(0, min(1, v))), bx + x, by + y, max(1, h * 0.045 - 0.6), max(1, h * 0.045 - 0.6));
        }
      }
      tiles(p, w, h, h * 0.82, floor(w / (h * 0.3)), f, ['#ff8fe0', '#8fe8ff', '#ffe08a'], '#4a1242');
      booth(p, w * 0.855, h * 0.88, h * 0.62, '#ff8fe0', f, '#ff5ac0');
      crowd(p, w * 0.25, w * 0.72, h * 0.94, h * 0.5, h * 0.28, f, '#3a0c34', '#ff9ae4', 0.35, 's1');
      crowd(p, w * 0.03, w * 0.74, h * 1.07, h * 0.62, h * 0.45, f, '#16040f', '#ffc4f0', 0.3, 's2');
    },
  },
  rave: {
    back(p, w, h) {
      p.fade(0, 0, w, h, ['#070b04', '#16240a', '#22360e', '#0c1406']);
      for (let x = 0; x < w; x += max(3, h * 0.09)) p.box('#1a2a0c', x, h * 0.2, 1, h * 0.64); // sheet metal
      p.box('#3a5a16', 0, h * 0.17, w, max(1, h * 0.03));
      p.box('#3a5a16', 0, h * 0.03, w, max(1, h * 0.03));
      for (let x = 0; x < w; x += h * 0.28) (p.line('#3a5a16', x, h * 0.18, x + h * 0.14, h * 0.04), p.line('#3a5a16', x + h * 0.14, h * 0.04, x + h * 0.28, h * 0.18)); // prettier-ignore
      // crates and a fork-lift truck
      const crate = (x, y, s, c) => {
        p.box(c, x, y, s, s);
        p.box(mix(c, '#000000', 0.45), x, y + s * 0.45, s, max(1, s * 0.1));
        p.box(mix(c, '#ffffff', 0.25), x, y, s, 1);
        p.box(mix(c, '#000000', 0.3), x + s - 1, y, 1, s);
      };
      const s = h * 0.27;
      for (const [i, j, c] of [[0, 0, '#6a4a20'], [1, 0, '#7a5626'], [2, 0, '#5a3e1a'], [0, 1, '#7a5626'], [1, 1, '#4a7a30'], [0, 2, '#6a4a20']]) crate(w * 0.01 + i * s, h * 0.84 - (j + 1) * s, s - 1, c); // prettier-ignore
      const x = w * 0.02 + s * 3.4,
        y = h * 0.84;
      p.box('#ffb52e', x, y - h * 0.26, h * 0.36, h * 0.2);
      p.box('#ffb52e', x, y - h * 0.5, max(1, h * 0.03), h * 0.26);
      p.box('#ffb52e', x, y - h * 0.5, h * 0.28, max(1, h * 0.03));
      p.box('#0c1406', x + h * 0.38, y - h * 0.56, max(1, h * 0.04), h * 0.56);
      p.box('#8a9a70', x + h * 0.4, y - h * 0.05, h * 0.2, max(1, h * 0.03));
      for (const k of [0.08, 0.28]) p.oval('#05070a', x + h * k, y - h * 0.05, h * 0.07);
      p.box('#0a1005', w * 0.71, h * 0.24, w * 0.3, h * 0.62); // the wall of sound
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 2; j++) speaker(p, w * 0.71 + i * w * 0.06, h * (0.55 + j * 0.31), w * 0.058, h * 0.3, '#c8ff4a', 1);
    },
    live(p, w, h, f) {
      const o = [0, 1, 2, 1][f] * 0.06;
      for (let i = 0; i < 7; i++) {
        const a = PI * (0.56 + i * 0.07) + o;
        laser(p, i % 2 ? '#59ffa8' : '#c8ff4a', w * 0.86, h * 0.2, w * 0.86 + cos(a) * w, h * 0.2 + sin(a) * w * 0.5);
      }
      p.glow('#c8ff4a', w * 0.86, h * 0.2, h * 0.5, 0.7);
      p.fade(0, round(h * 0.86), w, h - round(h * 0.86), ['#2a4210', '#0a1004']);
      booth(p, w * 0.855, h * 0.9, h * 0.6, '#c8ff4a', f, '#e0a020');
      crowd(p, w * 0.25, w * 0.72, h * 0.95, h * 0.5, h * 0.24, f, '#1a2a0c', '#a8e030', 0.6, 'r1');
      crowd(p, w * 0.03, w * 0.75, h * 1.08, h * 0.6, h * 0.36, f, '#060a03', '#dcff80', 0.65, 'r2');
    },
  },
  dub: {
    back(p, w, h) {
      p.fade(0, 0, w, h, ['#031416', '#0a2e30', '#0c3a3a', '#062022']);
      // the harbour through tall windows
      const y = h * 0.12,
        hh = h * 0.56;
      p.fade(0, round(y), round(w * 0.7), round(hh), ['#0a3440', '#1c8a84', '#8af0d8']);
      p.box('#0a3a40', 0, y + hh * 0.72, w * 0.7, hh * 0.28);
      const crane = (x, k) => {
        p.box('#04181c', x, y + hh * (0.72 - 0.5 * k), max(1, h * 0.03), hh * 0.5 * k);
        p.box('#04181c', x + h * 0.14 * k, y + hh * (0.72 - 0.5 * k), max(1, h * 0.03), hh * 0.5 * k);
        p.line('#04181c', x - h * 0.1, y + hh * (0.72 - 0.5 * k), x + h * 0.55 * k, y + hh * (0.72 - 0.62 * k), max(1, round(h * 0.025)));
        p.box('#ff5a4a', x + h * 0.55 * k, y + hh * (0.72 - 0.64 * k), 1, 1);
      };
      crane(w * 0.16, 1);
      crane(w * 0.27, 0.75);
      crane(w * 0.56, 0.9);
      p.poly('#031214', [[w * 0.36, y + hh * 0.66], [w * 0.5, y + hh * 0.66], [w * 0.485, y + hh * 0.78], [w * 0.375, y + hh * 0.78]]); // prettier-ignore
      p.box('#ffcf8a', w * 0.46, y + hh * 0.57, max(1, h * 0.05), max(1, h * 0.04));
      for (let i = 0; i < 26; i++)
        p.box(i % 3 ? '#4fe0c8' : '#ffcf8a', (i * 37) % (w * 0.68), y + hh * (0.76 + ((i * 13) % 20) / 90), 2 + (i % 4), 1);
      for (let x = 0; x <= w * 0.7; x += h * 0.62) (p.box('#031416', x, y, max(1, h * 0.05), hh), p.box('#1c5654', x + h * 0.05, y, 1, hh)); // prettier-ignore
      p.box('#031416', 0, y + hh * 0.34, w * 0.7, max(1, h * 0.03));
      p.box('#031416', 0, y - 2, w * 0.7, 2);
      p.fade(0, round(h * 0.84), w, h - round(h * 0.84), ['#14504c', '#041614']);
      speaker(p, w * 0.715, h * 0.88, h * 0.4, h * 0.7, '#4fe0c8', 3);
      speaker(p, w * 0.94, h * 0.88, h * 0.4, h * 0.7, '#4fe0c8', 3);
      // a long sofa
      p.box('#0c4440', w * 0.04, h * 0.64, h * 1.3, h * 0.22);
      p.box('#1c706a', w * 0.04, h * 0.64, h * 1.3, max(1, h * 0.04));
      p.box('#08302e', w * 0.04 - h * 0.06, h * 0.7, h * 0.1, h * 0.18);
      p.box('#08302e', w * 0.04 + h * 1.26, h * 0.7, h * 0.1, h * 0.18);
    },
    live(p, w, h, f) {
      p.glow('#4fe0c8', w * 0.86, h * 0.5, h * 1.1, 0.35);
      booth(p, w * 0.855, h * 0.9, h * 0.6, '#4fe0c8', f, '#1c8a80');
      for (const [x, k] of [
        [0.08, 0],
        [0.13, 1],
      ]) {
        // prettier-ignore
        // two who sit
        p.box('#041210', w * x + h * k * 0.1, h * 0.56, h * 0.16, h * 0.22);
        p.oval('#041210', w * x + h * (k * 0.1 + 0.08), h * 0.5 + (((f >> 1) + k) % 2 ? 1 : 0), h * 0.065);
      }
      crowd(p, w * 0.36, w * 0.7, h * 0.95, h * 0.56, h * 0.5, f >> 1, '#08302e', '#4fe0c8', 0.08, 'u1');
      crowd(p, w * 0.24, w * 0.74, h * 1.08, h * 0.64, h * 0.95, f >> 1, '#020c0c', '#a0fff0', 0.05, 'u3');
      const d = dice('fog');
      for (let i = 0; i < w / 4; i++)
        p.box(mix('#14504c', '#a0fff0', d() * 0.5), (d() * w + f * 2) % w, h * (0.84 + d() * 0.15), 3 + d() * 8, 1);
    },
  },
  trance: {
    back(p, w, h) {
      p.fade(0, 0, w, h, ['#120a34', '#3a2480', '#a04aa0', '#ff8a5a', '#ffd890']);
      const d = dice('town'),
        q = dice('stars');
      for (let i = 0; i < w / 8; i++) p.box('#d8ccff', q() * w, q() * h * 0.3, 1, 1);
      p.oval('#fff4d0', w * 0.5, h * 0.48, h * 0.24);
      p.glow('#ffc070', w * 0.5, h * 0.5, h * 1.2, 0.7);
      for (let i = 0; i < 4; i++) p.box('#ff9a6a', w * 0.5 - h * 0.24, h * (0.48 + i * 0.055), h * 0.48, max(1, h * 0.012));
      for (const [x, y, l] of [[0.12, 0.3, 0.16], [0.3, 0.42, 0.2], [0.62, 0.33, 0.2], [0.8, 0.46, 0.14]]) p.box('#ff9ab0', w * x, h * y, w * l, max(1, h * 0.025)); // prettier-ignore
      for (let x = 0; x < w;) {
        const bw = h * (0.1 + d() * 0.2),
          bh = h * (0.1 + d() * 0.24);
        p.box('#3a1f5c', x, h * 0.84 - bh, bw, bh);
        for (let i = 0; i < 3; i++) p.box('#ffd890', x + 1 + d() * (bw - 2), h * 0.84 - d() * bh, 1, 1);
        x += bw;
      }
      // the water tower and the platform
      const t = w * 0.1;
      p.box('#150b2a', t, h * 0.24, h * 0.44, h * 0.34);
      p.poly('#150b2a', [[t - 1, h * 0.24], [t + h * 0.22, h * 0.14], [t + h * 0.44 + 1, h * 0.24]]); // prettier-ignore
      p.box('#a58bff', t, h * 0.24, 1, h * 0.34);
      for (const k of [0.04, 0.2, 0.38]) p.box('#150b2a', t + h * k, h * 0.58, max(1, h * 0.03), h * 0.28);
      p.box('#1c1038', 0, h * 0.84, w, h * 0.16);
      p.box('#ffd84a', 0, h * 0.86, w, max(1, h * 0.03));
      p.box('#150b2a', w * 0.66, h * 0.26, max(1, h * 0.04), h * 0.6);
      p.box('#f0eaff', w * 0.66 - h * 0.18, h * 0.2, h * 0.42, h * 0.2);
      p.box('#a58bff', w * 0.66 - h * 0.18, h * 0.35, h * 0.42, h * 0.05);
      p.digits('#2a1a5a', '0', w * 0.66, h * 0.215, max(1, round(h / 42)));
      speaker(p, w * 0.73, h * 0.88, h * 0.3, h * 0.5, '#a58bff', 2);
      speaker(p, w * 0.95, h * 0.88, h * 0.3, h * 0.5, '#a58bff', 2);
    },
    live(p, w, h, f) {
      for (let i = 0; i < 5; i++)
        beam(p, '#ffe0b0', w * 0.5, h * 0.48, w * (0.1 + i * 0.2) + [0, 3, 6, 3][f] * (h / 40), 0, h * 0.14, 0.16);
      booth(p, w * 0.855, h * 0.9, h * 0.6, '#a58bff', f, '#e8e4f4');
      crowd(p, w * 0.24, w * 0.73, h * 0.95, h * 0.5, h * 0.26, f, '#2a1648', '#ffb080', 0.55, 't1');
      crowd(p, w * 0.03, w * 0.75, h * 1.07, h * 0.6, h * 0.4, f, '#0c0618', '#ffd0a0', 0.6, 't2');
    },
  },
};
export const FRAMES = 4;
/** A floor as a strip of four pictures. big: for the stage, otherwise for the building's window */
export const room = (id, big) =>
  keep(`room ${id} ${!!big}`, () => strip(big ? 440 : 148, big ? 84 : 40, FRAMES, ROOMS[id].back, ROOMS[id].live));
/** The same with the shutter down */
export const shuttered = (id, big) =>
  keep(`shut ${id} ${!!big}`, () => {
    const [w, h] = big ? [440, 84] : [148, 40],
      c = floorOf(id).colour,
      k = make(w, h),
      p = pen(k.getContext('2d')),
      s = big ? 6 : 4;
    p.box('#0a0810', 0, 0, w, h);
    for (let y = 0; y < h * 0.9; y += s) {
      p.box(mix('#1c1826', c, 0.06), 0, y, w, s);
      p.box(mix('#2e2838', c, 0.14), 0, y, w, 1);
      p.box('#0c0a12', 0, y + s - 1, w, 1);
    }
    for (let x = big ? 73 : 42; x < w; x += big ? 147 : 84) p.box('#0c0a12', x, 0, big ? 5 : 3, h * 0.9);
    p.box('#0c0a12', 0, h * 0.9, w, h * 0.1);
    p.box(mix('#0c0a12', c, 0.75), 0, h * 0.94, w, 1);
    p.glow(c, w / 2, h, h * 1.5, 0.28);
    const x = w / 2,
      y = h * 0.66,
      q = big ? 2 : 1;
    p.ring('#a79fb8', x, y - 4 * q, 3.5 * q, 1.5 * q);
    p.box('#d8c48a', x - 5 * q, y - 2 * q, 10 * q, 8 * q);
    p.box('#3a2c14', x - q, y + q, 2 * q, 3 * q);
    return k;
  });

/** What lies beside the building: the sky, the street at four sixths, and what is under it */
export const outside = () =>
  keep('outside', () => {
    const w = 24,
      h = 252,
      st = 168,
      k = make(w, h),
      p = pen(k.getContext('2d'));
    p.fade(0, 0, w, st, ['#0a0620', '#241046', '#5a1e5c', '#a83a5a']);
    const d = dice('sky');
    for (let i = 0; i < 16; i++) p.box('#cfc4ff', d() * w, d() * 80, 1, 1);
    p.oval('#fff0c8', 13, 22, 6);
    p.oval('#241046', 16, 20, 5);
    for (const [x, y, bw] of [
      [0, 104, 8],
      [7, 122, 7],
      [13, 96, 6],
      [18, 130, 6],
    ]) {
      // prettier-ignore
      p.box('#1a0c30', x, y, bw, st - y);
      for (let j = y + 3; j < st - 4; j += 4)
        for (let i = x + 1; i < x + bw - 1; i += 2) if (d() > 0.55) p.box(d() > 0.5 ? '#ffd27a' : '#ff8fb0', i, j, 1, 2);
    }
    p.box('#0c0816', 8, st - 34, 1, 34);
    p.box('#0c0816', 8, st - 34, 7, 1);
    p.box('#fff0c0', 12, st - 33, 4, 2);
    p.glow('#ffc060', 14, st - 32, 18, 0.9);
    p.box('#6a5a78', 0, st - 2, w, 3);
    p.box('#ffd27a', 0, st - 2, w, 1);
    p.fade(0, st + 1, w, h - st - 1, ['#2c1c1e', '#1a1016', '#0c070c']);
    for (let i = 0; i < 26; i++) p.box('#3e2a28', d() * w, st + 6 + d() * 76, 1 + d() * 3, 1);
    p.box('#3a5a68', 0, st + 16, w, 4);
    p.box('#6a98a8', 0, st + 16, w, 1);
    p.box('#3a5a68', 15, st + 20, 4, 40);
    p.box('#6a98a8', 15, st + 20, 1, 40);
    p.box('#3a5a68', 15, st + 58, 9, 4);
    return k;
  });

/** The door, before ten medals. n of the ten bulbs over it are lit */
export const door = n =>
  keep('door ' + n, () => {
    const w = 440,
      h = 120,
      k = make(w, h),
      p = pen(k.getContext('2d')),
      d = dice('bricks');
    p.fade(0, 0, w, h, ['#0a0814', '#17101f', '#1d1322']);
    for (let j = 0; j < 100; j += 6)
      for (let i = (j / 6) % 2 ? -6 : 0; i < w; i += 12) p.box(mix('#1f1626', '#3a2436', d() * 0.7), i, j, 11, 5);
    // pipes, a meter, old posters
    p.box('#2c2a3a', 60, 0, 5, 100);
    p.box('#565470', 60, 0, 1, 100);
    p.box('#2c2a3a', 350, 0, 4, 100);
    p.box('#2c2a3a', 350, 30, 60, 4);
    [
      ['#5fc8ff', 96],
      ['#ff8fe0', 122],
      ['#c8ff4a', 300],
      ['#ffd84a', 326],
    ].forEach(([c, x], i) => {
      // prettier-ignore
      p.box(mix(c, '#1f1626', 0.55), x, 46 + (i % 2) * 4, 20, 28);
      p.oval(mix(c, '#1f1626', 0.25), x + 10, 56 + (i % 2) * 4, 6);
      p.box('#1f1626', x + 3, 67 + (i % 2) * 4, 14, 1);
      p.box('#1f1626', x + 3, 70 + (i % 2) * 4, 9, 1);
    });
    // the door itself
    p.box('#0a0710', 186, 14, 68, 88);
    p.box('#3a3350', 190, 18, 60, 84);
    p.box('#4c4468', 192, 20, 56, 2);
    for (const y of [20, 62]) p.box('#2c2640', 196, y + 6, 48, 30);
    for (let j = 0; j < 3; j++) for (const x of [193, 246]) p.box('#6a6088', x, 26 + j * 30, 2, 2);
    p.box('#0a0710', 204, 36, 32, 9);
    p.box('#ffb070', 206, 38, 28, 5);
    for (const x of [213, 224]) (p.box('#2a1018', x, 39, 5, 3), p.box('#ffffff', x + 1, 39, 1, 1)); // somebody looks out
    p.box('#ffd27a', 240, 64, 3, 8);
    p.glow('#ffb070', 220, 41, 40, 0.45);
    for (let i = 0; i < 10; i++) {
      const a = PI * (1.06 + (i / 9) * 0.88),
        x = 220 + cos(a) * 46,
        y = 30 + sin(a) * 24,
        on = i < n,
        c = ['#5fc8ff', '#ff8fe0', '#c8ff4a', '#ffd84a', '#a58bff'][i % 5];
      p.oval('#0a0710', x, y, 3.4);
      p.oval(on ? '#ffffff' : '#6a6088', x, y, 2);
      if (on) (p.ring(c, x, y, 3.2, 1), p.glow(c, x, y, 17, 0.85));
    }
    // ground, a puddle, crates, a cat that is on the list
    p.fade(0, 100, w, 20, ['#2c2233', '#120c18']);
    p.oval('#4a3a5c', 250, 111, 50, 4);
    for (let i = 0; i < n; i++) p.box(['#5fc8ff', '#ff8fe0', '#c8ff4a', '#ffd84a', '#a58bff'][i % 5], 212 + i * 8, 109 + (i % 3), 5, 1);
    p.box('#4a3420', 20, 78, 28, 24);
    p.box('#5c4228', 24, 60, 22, 18);
    for (const y of [84, 92, 66]) p.box('#2e2014', 20, y, 28, 1);
    p.oval('#07050b', 385, 94, 8, 8);
    p.oval('#07050b', 392, 84, 5);
    p.poly('#07050b', [[387, 82], [389, 76], [392, 81]]); // prettier-ignore
    p.poly('#07050b', [[393, 81], [396, 76], [397, 83]]); // prettier-ignore
    p.line('#07050b', 378, 98, 368, 92, 2);
    p.box('#c8ff4a', 390, 83, 1, 2);
    p.box('#c8ff4a', 394, 83, 1, 2);
    return k;
  });

// ---------------------------------------------------------------- the people behind the decks
const coat = (...c) => c;
const DJS = {
  Shinobu: { room: 'blue', hair: ['long', 'black'], coat: coat('charcoal', 'navy'), glasses: true, lip: '#7a4a6a' },
  Minato: { room: 'amber', hair: ['mop', 'brown'], coat: coat('olive', 'cream'), skin: 'warm', young: true, smile: 1 },
  Lumi: { room: 'violet', hair: ['bob', 'silver'], coat: coat('wine', 'cream'), shades: true, lip: '#ff4a8a', smile: 1, dye: '#ff5ac0' },
  Gantry: { room: 'green', hair: ['short', 'black'], coat: coat('olive', 'charcoal'), skin: 'warm', old: true, band: '#c8ff4a' },
  Nami: { room: 'green', hair: ['bob', 'black'], coat: coat('navy', 'cream'), tired: 1, lip: '#a85a64', dye: '#2aa898' },
  Hinode: { room: 'violet', hair: ['cap', 'silver'], coat: coat('navy', 'cream'), smile: 1 },
};
export const dj = f =>
  keep('dj ' + f.dj, () => {
    const o = DJS[f.dj],
      k = copy(paint(o)),
      g = k.getContext('2d'),
      p = pen(g),
      cx = FACE_W / 2;
    if (o.dye) {
      // hair in the floor's colour: only what is grey up there
      const im = g.getImageData(0, 0, FACE_W, 46),
        [R, G, B] = rgb(o.dye),
        D = im.data;
      for (let i = 0; i < D.length; i += 4) {
        const [r, a, b] = [D[i], D[i + 1], D[i + 2]],
          x = (i / 4) % FACE_W,
          y = floor(i / 4 / FACE_W);
        if (abs(x - cx) > 17 || y < 8 || (abs(x - cx) < 10 && y > 24) || max(r, a, b) - min(r, a, b) > 34) continue;
        const v = min(1.25, max(r, a, b) / 150 + 0.3);
        ((D[i] = R * v), (D[i + 1] = G * v), (D[i + 2] = B * v));
      }
      g.putImageData(im, 0, 0);
    }
    g.save();
    g.globalCompositeOperation = 'soft-light';
    const q = g.createLinearGradient(0, 0, FACE_W, 0);
    q.addColorStop(0, f.colour);
    q.addColorStop(0.55, f.colour + '30');
    q.addColorStop(1, '#00000060');
    g.fillStyle = q;
    g.fillRect(0, 0, FACE_W, FACE_H);
    g.restore();
    // headphones
    for (let a = PI * 1.04; a < PI * 1.97; a += 0.03)
      (p.box('#0c0913', cx + cos(a) * 17, 27 + sin(a) * 18, 3, 3), p.box(f.colour, cx + cos(a) * 17, 26 + sin(a) * 18, 2, 1));
    for (const s of [-1, 1]) {
      p.box('#0c0913', cx + s * 16 - 4, 24, 8, 14);
      p.box(f.colour, cx + s * 16 - 3, 25, 6, 12);
      p.box('#0c0913', cx + s * 16 - 2, 28, 4, 6);
    }
    return k;
  });

// ---------------------------------------------------------------- flyers
/** The printed top of a night's flyer */
export const flyer = n =>
  keep('flyer ' + n.id, () => {
    const w = 150,
      h = 40,
      c = floorOf(n.floor).colour,
      k = make(w, h),
      p = pen(k.getContext('2d')),
      deep = mix(c, '#14082a', 0.55),
      light = mix(c, '#ffffff', 0.45),
      q = n.no;
    p.box(q === 1 ? deep : c, 0, 0, w, h);
    const on = q === 1 ? mix(deep, c, 0.45) : mix(c, deep, 0.35);
    ({
      deep: () => {
        for (let i = 0; i < 9; i++) p.ring(on, [110, 30, 75][q], [40, 0, 46][q], 12 + i * 12, 5);
      },
      alley: () => {
        for (let i = -h; i < w + h; i += [14, 10, 20][q]) p.poly(on, [[i, h], [i + [7, 5, 10][q], h], [i + [7, 5, 10][q] + [h, -h, 14][q], 0], [i + [h, -h, 14][q], 0]]); // prettier-ignore
      },
      disco: () => {
        p.rays(on, [118, 75, 30][q], [20, -6, 46][q], [14, 20, 16][q], 0.3, 200);
      },
      rave: () => {
        const s = [10, 8, 20][q];
        for (let j = 0; j * s < h; j++)
          for (let i = 0; i * s < w; i++) if ((i + j) % 2) p.box(on, i * s + (q === 1 ? j * 3 : 0), j * s, s, s);
      },
      dub: () => {
        for (let j = 0; j < 7; j++)
          for (let x = 0; x < w; x++) p.box(on, x, j * [7, 6, 9][q] + sin((x + q * 30) / [9, 16, 24][q] + j * 0.7) * 3, 1, [3, 2, 5][q]);
      },
      trance: () => {
        p.rays(on, 75, [44, 60, 30][q], [18, 26, 12][q], 0.5, 200);
        p.oval(light, 75, [44, 50, 30][q], [20, 26, 15][q]);
      },
    })[n.floor]();
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 40; i++) p.oval(mix(c, deep, 0.7), i * 4 + (j % 2) * 2, h - j * 3, max(0.4, 1.9 - j * 0.24)); // printed in dots
    p.box(light, 0, 0, w, 1);
    return k;
  });

// ---------------------------------------------------------------- one street in every colour, and the light shows over it
const SW = 120,
  SH = 60;
const town = () =>
  keep('town', () => {
    const k = make(SW, SH),
      p = pen(k.getContext('2d')),
      d = dice('ginza');
    p.fade(0, 0, SW, 36, ['#0a0a1e', '#1a1638', '#4a2a4a']);
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = 60 + s * (8 + i * i * 2.1),
          y = 30 - 8 - i * 6 - d() * 5,
          bw = 9 + i * 4;
        p.poly(i % 2 ? '#191430' : '#221a3c', [[x, y], [x + s * bw, y - 4], [x + s * bw, 46 + i], [x, 33 + i * 1.6]]); // prettier-ignore
        for (let n = 0; n < 7 + i * 5; n++)
          p.box(
            d() > 0.35 ? '#ffd9a0' : '#9fd8ff',
            x + s * (2 + d() * (bw - 4)),
            y + 2 + d() * (28 + i * 2 - y * 0.9),
            1 + (i > 2),
            1 + (i > 3),
          );
        const c = ['#ff3b5c', '#4de8ff', '#ffb52e', '#ff5ad0', '#59ffa8', '#ff3b3b'][(i * 2 + (s > 0)) % 6],
          sh = 5 + i * 2.4;
        p.box('#0a0812', x + s * 2 - 1, y + 6, 3 + i * 0.9, sh + 2);
        p.box(c, x + s * 2, y + 7, 1 + i * 0.9, sh);
        p.glow(c, x + s * 2, y + 7 + sh / 2, 7 + i * 2, 0.5);
      }
    p.poly('#16121f', [[56, 33], [64, 33], [126, 60], [-6, 60]]); // prettier-ignore
    for (const s of [-1, 1])
      for (let i = 1; i < 6; i++) {
        const x = 60 + s * (4 + i * i * 1.6),
          y = 33 - i * 3.2;
        p.box('#5a5068', x, y, 1, 34 + i * 2.4 - y);
        p.box('#ffe0a8', x - s * i, y, max(1, i), 1);
        p.glow('#ffb060', x - s * i, y, 4 + i * 2, 0.55);
        p.glow('#ff9a50', x - s * (2 + i), 37 + i * 3.4, 3 + i * 1.6, 0.35);
      }
    for (let i = 0; i < 6; i++) p.box('#e8e0f0', 60 - 0.5 - i * 0.4, 35 + i * i * 0.9, 1 + i * 0.3, 1 + i * 0.5);
    for (const [c, x] of [['#ff3b5c', 42], ['#4de8ff', 80], ['#ffb52e', 26], ['#ff5ad0', 96]]) for (let j = 0; j < 6; j++) p.box(mix(c, '#16121f', 0.45 + j * 0.08), x + (j % 2), 43 + j * 2.6, 4 - j * 0.4, 1); // prettier-ignore
    const car = (x, y, s) => {
      p.box('#0c0914', x - 6 * s, y - 4 * s, 12 * s, 6 * s);
      p.box('#0c0914', x - 4.4 * s, y - 7 * s, 8.8 * s, 4 * s);
      p.box('#39456a', x - 3.6 * s, y - 6 * s, 7.2 * s, 2 * s);
      for (const k of [-1, 1]) (p.box('#ff3b3b', x + k * 4.4 * s - 1.4 * s, y - 2.6 * s, 2.8 * s, 1.2 * s), p.glow('#ff2a2a', x + k * 4.4 * s, y - 2 * s, 7 * s, 0.8)); // prettier-ignore
    };
    car(66, 39, 0.5);
    car(50, 52, 1.5);
    return k;
  });
const pixels = () => (pixels.d ||= town().getContext('2d').getImageData(0, 0, SW, SH).data);
const ramp = (cs, t) => {
  const k = t < 0.5 ? 0 : 1,
    f = min(1, (t - k * 0.5) * 2);
  return [0, 1, 2].map(i => cs[k][i] + (cs[k + 1][i] - cs[k][i]) * f);
};
/** The street's colours under a tint, as plain numbers */
function graded(id) {
  const t = TINTS.find(x => x.id === id),
    cs = t.c.map(rgb),
    D = pixels(),
    out = new Float32Array(SW * SH * 3);
  for (let i = 0; i < SW * SH; i++) {
    const [r, g, b] = [D[i * 4], D[i * 4 + 1], D[i * 4 + 2]],
      l = (r * 0.35 + g * 0.45 + b * 0.2) / 255,
      v = id === 'ultra' ? max(0, l * 1.7 - 0.22) : min(1, l * 1.25);
    let q;
    if (id === 'plain') q = [r, g, b];
    else if (id === 'vivid') q = [r, g, b].map(c => max(0, min(255, (c - l * 255) * 2.3 + l * 300)));
    else if (id === 'silver') q = r > 130 && r > g * 1.7 && r > b * 1.5 ? [255, 50, 50] : [l * 290, l * 290, l * 300];
    else {
      q = ramp(cs, min(1, v));
      if (['ultra', 'acid', 'infra', 'lagoon', 'dawn', 'sakura', 'hands'].includes(id)) q = q.map((c, j) => c * 0.78 + [r, g, b][j] * 0.3);
      if (id === 'dawn') q = q.map((c, j) => c + [26, 20, 44][j] * max(0, 1 - i / SW / 34));
    }
    out.set(q, i * 3);
  }
  return out;
}
const write = (k, y0, px) => {
  const g = k.getContext('2d'),
    im = g.createImageData(SW, SH);
  for (let i = 0; i < SW * SH; i++)
    ((im.data[i * 4] = px[i * 3]), (im.data[i * 4 + 1] = px[i * 3 + 1]), (im.data[i * 4 + 2] = px[i * 3 + 2]), (im.data[i * 4 + 3] = 255));
  g.putImageData(im, 0, y0);
};
export const street = id =>
  keep('street ' + id, () => {
    const k = make(SW, SH);
    write(k, 0, graded(id));
    return k;
  });
const hue = t => [0, 1, 2].map(i => 127 + 127 * cos(6.283 * (t + i / 3))),
  wrap = x => x - floor(x);
/** x and y from -1 to 1 with the vanishing point at 0, t from 0 to 1 and round again; at(x, y, channel) reads the street; r is how far out */
const SHOW = {
  mirror(x, y, t, at, r) {
    const a = atan2(y, x),
      n = PI / 3,
      f = abs(wrap(a / n + 0.5 * sin(t * 6.283) * 0.2 + 10) - 0.5) * n,
      k = max(0, min(1, (r - 0.42) * 5)),
      q = r * 0.55 + 0.06;
    return [0, 1, 2].map(i => at(x, y, i) * (1 - k) + k * (at(cos(f) * q, sin(f) * q * 1.3, i) * 1.25 + hue(a / 6.283 + t)[i] * 0.22));
  },
  liquid(x, y, t, at, r) {
    const w = t * 6.283,
      v = sin(x * 4 + 2 * sin(w)) + sin(y * 5 - 1.6 * cos(w)) + sin((x + y) * 3 + w),
      k = max(0, min(1, (r - 0.28) * 2)) * (v > 0.2 ? 0.75 : v > -0.1 ? 0.45 : 0.12);
    const h = hue(v * 0.22 + 0.1);
    return [0, 1, 2].map(i => at(x + k * 0.05 * sin(w), y, i) * (1 - k * 0.75) + h[i] * k);
  },
  prism(x, y, t, at) {
    const k = 0.11 + 0.05 * sin(t * 6.283);
    return [0, 1, 2].map(i => max(at(x * (1 + (i - 1) * k), y * (1 + (i - 1) * k), i), at(x * (1 + (i - 1) * k * 2), y, i) * 0.7) * 1.15);
  },
  ball(x, y, t, at, r) {
    const a = atan2(y, x) / 6.283 + t / 14,
      ring = floor(r * 7),
      u = wrap(a * 14 + ring * 0.5) - 0.5,
      v = r * 7 - ring - 0.5,
      on = hypot(u * 1.2, v) < 0.27 && r > 0.25;
    return [0, 1, 2].map(i => at(x, y, i) * 0.85 + (on ? 130 + hue(ring * 0.17)[i] * 0.4 : 0));
  },
  grid(x, y, t, at) {
    const d = 0.35 / max(0.04, abs(y)),
      a = abs(wrap(x * d * 1.6) - 0.5) < 0.035 * d,
      b = abs(wrap(d * 1.4 + t) - 0.5) > 0.5 - 0.05 * d,
      k = (a || b) && abs(y) > 0.09 ? min(1, abs(y) * 1.5 + 0.1) : 0;
    return [at(x, y, 0) * 0.8 + 40 * k, at(x, y, 1) * 0.8 + 235 * k, at(x, y, 2) * 0.8 + 130 * k];
  },
  rings(x, y, t, at, r) {
    const q = wrap(r * 2.4 - t),
      k = q > 0.78 ? max(0, min(1, r * 1.4)) : 0,
      h = hue(floor(r * 2.4 - t) * 0.21 + 0.55);
    return [0, 1, 2].map(i => at(x * (1 - k * 0.06), y * (1 - k * 0.06), i) + h[i] * k * 0.75);
  },
  rays(x, y, t, at, r) {
    const a = atan2(y, x) / 6.283,
      k = (wrap(a * 16 + t) < 0.45 ? 0.55 : 0.1) * min(1, r * 2) + max(0, 0.5 - r * 1.6);
    return [at(x, y, 0) * 0.8 + 255 * k, at(x, y, 1) * 0.8 + 170 * k, at(x, y, 2) * 0.8 + 70 * k];
  },
};
export const SHOW_FRAMES = 8;
/** A light show over the street, eight pictures that go round, or one. tint: the colours under it */
export const show = (id, tint = 'vivid', still = false) =>
  keep(`show ${id} ${tint} ${still}`, () => {
    const S = graded(tint),
      n = still ? 1 : SHOW_FRAMES,
      k = make(SW, SH * n),
      out = new Float32Array(SW * SH * 3);
    const at = (x, y, i) => {
      const u = max(0, min(SW - 1, round((x + 1) * 60))),
        v = max(0, min(SH - 1, round(33 + y * 60)));
      return S[(v * SW + u) * 3 + i];
    };
    for (let f = 0; f < n; f++) {
      for (let j = 0; j < SH; j++)
        for (let i = 0; i < SW; i++) {
          const x = i / 60 - 1,
            y = (j - 33) / 60;
          out.set(SHOW[id](x, y, f / SHOW_FRAMES, at, hypot(x, y * 1.6)), (j * SW + i) * 3);
        }
      write(
        k,
        f * SH,
        out.map(v => max(0, min(255, v))),
      );
    }
    return k;
  });

// ---------------------------------------------------------------- the turntable
export const deck = () =>
  keep('deck', () => {
    const k = make(140, 112),
      p = pen(k.getContext('2d'));
    p.fade(0, 0, 140, 112, ['#3a3648', '#26222f', '#1a1722']);
    p.box('#6a6480', 0, 0, 140, 1);
    p.box('#0c0a12', 0, 108, 140, 4);
    p.oval('#0a0810', 56, 55, 52);
    p.ring('#8a84a0', 56, 55, 51, 2);
    for (let a = 0; a < PI * 2; a += PI / 40) p.box('#e8e2f4', 56 + cos(a) * 50, 55 + sin(a) * 50, 1, 1);
    p.oval('#15121c', 56, 55, 47);
    p.box('#0c0a12', 128, 52, 5, 44); // pitch
    p.box('#d8d2e4', 126, 70, 9, 5);
    p.box('#ff4d6d', 126, 72, 9, 1);
    p.box('#0c0a12', 4, 96, 16, 9);
    p.box('#59ffa8', 6, 98, 12, 5);
    return k;
  });
export const arm = () =>
  keep('arm', () => {
    const k = make(140, 112),
      p = pen(k.getContext('2d'));
    p.oval('#4a4658', 122, 22, 12);
    p.oval('#a8a2bc', 122, 22, 8);
    p.line('#0c0a12', 123, 23, 117, 62, 4);
    p.line('#0c0a12', 117, 63, 91, 84, 4);
    p.line('#e8e2f4', 122, 20, 116, 62, 2);
    p.line('#e8e2f4', 116, 62, 92, 82, 2);
    p.box('#4a4658', 119, 2, 7, 9);
    p.poly('#1a1722', [[95, 76], [99, 81], [88, 91], [83, 86]]); // prettier-ignore
    p.poly('#ff4d6d', [[95, 77], [97, 80], [93, 83], [91, 80]]); // prettier-ignore
    return k;
  });
/** A record with the middle of its cover as the label */
export const record = title =>
  keep('record ' + title, () => {
    const k = make(96, 96),
      g = k.getContext('2d'),
      p = pen(g);
    p.oval('#0b0910', 48, 48, 47);
    for (let r = 45; r > 19; r -= 2) p.ring(r % 6 === 1 ? '#2c2836' : '#17141e', 48, 48, r, 1);
    g.save();
    g.beginPath();
    g.arc(48, 48, 17, 0, 7);
    g.clip();
    if (title)
      g.drawImage(
        keep('sleeve ' + title, () => sleeve(make(96, 96), title)),
        18,
        18,
        60,
        60,
      );
    else p.box('#4a4458', 0, 0, 96, 96);
    g.restore();
    p.oval('#0b0910', 48, 48, 2);
    return k;
  });
