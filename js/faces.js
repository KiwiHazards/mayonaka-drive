// The story's pictures, painted by code at one dot per pixel: five portraits, the inside of the bar, and the umbrella crest.
import { canvas } from './pixels.js';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  { abs, hypot, sqrt } = Math,
  BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
  dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
export const FACE_W = 60,
  FACE_H = 68;

/** A painter for one picture: tone(list, k, x, y) picks a colour from a dark-to-light list, with a dither between neighbours */
function brush(g) {
  const dot = (x, y, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    },
    tone = (list, k, x, y, soft = 0.6) => {
      const n = list.length;
      dot(x, y, list[Math.max(0, Math.min(n - 1, Math.floor(clamp(k) * (n - 1) + 0.5 + dither(x, y) * soft)))]);
    },
    rect = (c, x, y, w, h) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
  return { dot, tone, rect };
}
const SKIN = {
  pale: ['#2c1524', '#5c2c38', '#93503f', '#c98662', '#edb98e', '#ffe0bc'],
  warm: ['#28131f', '#54282f', '#875036', '#b87a50', '#dcA878', '#f6d3a2'].map(c => c.toLowerCase()),
};

/**
 * One portrait. o: {skin, rim (the neon on the right side), room [dark, light], jaw (half width at the chin), cheek, top (y of the crown), chin,
 *  hair(q) paints hair and returns true where it covers, coat(q) the clothes, face(b) the features}
 */
export const bust = o =>
  canvas(FACE_W, FACE_H, g => {
    const b = brush(g),
      cx = 29,
      top = 13,
      chin = o.chin ?? 46,
      skin = SKIN[o.skin || 'pale'],
      eye = 30;
    // the room: lamplight through a blind
    for (let y = 0; y < FACE_H; y++)
      for (let x = 0; x < FACE_W; x++) {
        const slat = (y + Math.floor(x * 0.22)) % 7 < 3 ? 1 : 0,
          pool = clamp(1 - hypot((x - 9) / 34, (y - 20) / 40));
        b.tone(o.room, 0.16 + pool * (0.34 + slat * 0.34), x, y);
      }
    const half = y => {
      // half the width of the head at height y
      if (y < top || y > chin) return 0;
      const mid = 27;
      if (y <= mid) return o.cheek * sqrt(clamp(1 - ((mid - y) / (mid - top + 1)) ** 2));
      const k = (y - mid) / (chin - mid);
      return o.cheek + (o.jaw - o.cheek) * k ** 1.7 - (k > 0.86 ? (k - 0.86) * 26 : 0);
    };
    // the neck and the clothes come first
    for (let y = chin - 7; y < FACE_H; y++)
      for (let x = 0; x < FACE_W; x++) {
        const u = x - cx,
          neck = o.neck ?? 6.5;
        if (y < chin + 15 && abs(u) < neck + Math.max(0, y - chin - 3) * 0.6)
          b.tone(skin, 0.42 - u * 0.018 - (y < chin + 4 ? 0.26 : 0.08), x, y);
        const c = o.coat(u, y - chin, x, y);
        if (c) b.tone(c[0], c[1], x, y);
      }
    // ears
    if (o.ears !== false)
      for (const s of [-1, 1])
        for (let y = 28; y < 36; y++)
          for (let i = 0; i < 3; i++) {
            const x = Math.round(cx + s * (half(y) + i - 0.5));
            if (i < 2 || (y > 28 && y < 34)) b.tone(skin, s < 0 ? 0.72 - i * 0.12 : 0.34, x, y);
          }
    // the head, lit from the left, with the neon along its right edge
    for (let y = top; y <= chin; y++) {
      const w = half(y);
      for (let x = Math.ceil(cx - w); x <= cx + w; x++) {
        const u = (x - cx) / w,
          v = (y - 30) / 17;
        let k = 0.74 - u * 0.3 - v * 0.06 - u * u * 0.16;
        if (abs(y - eye) < 3 && abs(abs(x - cx) - 6.5) < 4.5) k -= 0.12; // sockets
        if (y > eye + 4 && y < 40 && abs(u) > 0.4) k -= (o.hollow ?? 0) * (abs(u) - 0.4);
        if (y > chin - 3) k -= 0.12;
        b.tone(skin, k, x, y);
        if (u > 0.86 && y > 18) b.dot(x, y, o.rim);
      }
    }
    // the nose and its shadow
    for (let y = 31; y < 38; y++) {
      b.dot(cx + 1, y, skin[3]);
      if (y > 34) b.dot(cx + 2, y, skin[2]);
    }
    for (let x = -2; x < 3; x++) b.dot(cx + x, 38, x < 0 ? skin[3] : skin[2]);
    b.dot(cx - 1, 36, skin[5]);
    b.dot(cx - 1, 37, skin[5]);
    o.face(b, skin, cx, eye, chin);
    // hair last
    for (let y = 0; y < FACE_H; y++)
      for (let x = 0; x < FACE_W; x++) {
        const h = o.hair(x - cx, y, half(y), x);
        if (h) b.tone(h[0], h[1], x, y, 0.9);
      }
    o.over?.(b, skin, cx, eye, chin);
  });
/** Eyes: w wide, looking towards `look`; lid colour; heavy 0..2 for tired or narrow */
export const eyes = (
  b,
  cx,
  y,
  { gap = 4, w = 6, white = '#f4e6d2', iris = '#2a1a1c', lid = '#2a1018', look = 0, narrow = 0, lash = 0 },
) => {
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? cx - gap - w + 1 : cx + gap;
    b.rect(lid, x0, y - 1, w, 1);
    b.dot(s < 0 ? x0 : x0 + w - 1, y, lid);
    if (lash) b.dot(s < 0 ? x0 - 1 : x0 + w, y - 1 - (lash > 1 ? 1 : 0), lid);
    b.rect(s < 0 ? white : '#cdb6b0', x0 + (s < 0 ? 1 : 0), y, w - 1, narrow ? 1 : 2);
    const i = x0 + Math.floor(w / 2) - 1 + look;
    b.rect(iris, i, y, 2, narrow ? 1 : 2);
    if (!narrow) b.dot(i, y, '#ffffff');
    b.rect('#7a4038', x0 + 1, y + (narrow ? 1 : 2), w - 2, 1);
  }
};
export const brows = (b, cx, y, c, { gap = 3, w = 7, tilt = 0, thick = 1 }) => {
  for (const s of [-1, 1])
    for (let i = 0; i < w; i++)
      b.rect(c, s < 0 ? cx - gap - i : cx + gap + i, Math.round(y - (i / w) * tilt), 1, i < 2 || thick < 2 ? 1 : thick);
};
export const mouth = (b, cx, y, w, c, { smile = 0, lip } = {}) => {
  for (let x = -w; x <= w; x++) {
    const up = abs(x) > w - 2 ? smile : 0;
    b.dot(cx + x, y - up, c);
    if (lip && abs(x) < w - 1) b.dot(cx + x, y + 1, lip);
    if (lip && abs(x) < w - 2 && x) b.dot(cx + x, y - 1, lip);
  }
};
const noise = (x, y) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
export const BLACK = ['#08060c', '#14111c', '#241d2e', '#3b3046', '#5b4a63'],
  shirt = ['#5c5064', '#9a8a92', '#d6c8c0', '#fff4e4'];
/** A jacket with lapels over a shirt. v: rows below the chin */
export const suit =
  (cloth, { tie = null, tieAt = 1, open = 5, wide = 27, collar = shirt } = {}) =>
  (u, v) => {
    const slope = 5 + abs(u) * 0.3 + Math.max(0, abs(u) - 20) * 0.5;
    if (v < slope || abs(u) > wide + v * 0.2) return null;
    const vee = open + 7 - (v - 5) * 0.42;
    if (abs(u) < vee) {
      if (tie && abs(u) < (v < 11 ? 2.2 : 2.8)) return [tie, tieAt * (0.55 - u * 0.1) + ((v + u) % 4 < 1 ? 0.28 : 0)];
      if (v < 11 && abs(abs(u) - 4 - (v - 5) * 0.25) < 0.7) return [collar, 0.2];
      return [collar, u < 0 ? 0.92 : 0.45];
    }
    if (abs(abs(u) - vee - 5.5) < 0.6 && v > 9) return [cloth, 0.05];
    const lapel = abs(u) < vee + 5.5 ? 0.2 : 0;
    return [cloth, (u < 0 ? 0.52 : 0.2) + lapel - abs(u) * 0.006];
  };

const FACES = {
  // late forties, hair up, a red lip and a bar apron over a dark kimono
  michiyo: () =>
    bust({
      room: ['#1c0d1c', '#40162a', '#7a2c34', '#b8583a', '#eca050'],
      rim: '#ff7aa8',
      cheek: 13.4,
      jaw: 6.4,
      chin: 45,
      neck: 5.2,
      ears: false,
      coat(u, v) {
        const slope = 6 + abs(u) * 0.36;
        if (v < slope || abs(u) > 25 + v * 0.2) return null;
        const K = ['#0e1430', '#1b2752', '#2f4480', '#5876b8'],
          white = ['#a08a94', '#e4d2c8', '#fff6e8'],
          fold = u * 0.75 + 11 - v * 0.62; // the collars cross, left over right
        const d = u < 0 ? abs(u) - (13 - v * 0.62) : abs(u) - (13 - v * 0.62);
        if (d < 0) return v < 14 ? null : [K, 0.5];
        if (d < 2) return [white, u < 0 ? 0.9 : 0.4];
        if (d < 5.5) return [['#2a0f1c', '#6c1f34', '#a83a4a'], u < 0 ? 0.9 : 0.3];
        const pat = (Math.floor(u / 3) + Math.floor(v / 3)) % 4 === 0 && fold;
        return [K, (u < 0 ? 0.5 : 0.16) + (pat ? 0.3 : 0)];
      },
      face(b, s, cx, e) {
        brows(b, cx, e - 5, '#3a1a22', { gap: 4, w: 7, tilt: -1 });
        eyes(b, cx, e, { gap: 4, w: 6, lash: 2, look: 0, iris: '#3a1c18' });
        b.rect('#e88a78', cx - 11, e + 6, 4, 1);
        mouth(b, cx, 41, 4, '#7a1428', { smile: 1, lip: '#d8364a' });
        b.dot(cx + 6, 43, '#5a2028'); // a mole
      },
      hair(u, y, w) {
        const H = ['#0c070e', '#1c1018', '#38202a', '#6a3c3c', '#a8664c'],
          crown = hypot(u / 16.5, (y - 23) / 13.5),
          bun = hypot((u - 3) / 9, (y - 6) / 6.5);
        const shine = (q, k) => [H, clamp(0.3 - u * 0.016 + (abs(q - 0.62) < 0.12 ? 0.4 : 0) + k)];
        if (bun < 1) return shine(bun, 0.05);
        if (y > 34 || crown > 1) return null;
        const line = y < 17 ? 99 : 0,
          part = 15.5 + ((u + 5) / 9) ** 2 * 2.2; // swept from a parting on the left
        if (y < part || line) return shine(crown, 0);
        if (abs(u) > w - 2.2 && y < 33) return shine(crown, -0.1);
        return null;
      },
      over(b, s, cx) {
        // a hairpin and an earring
        b.rect('#ffd27a', cx + 8, 3, 7, 1);
        b.rect('#ff5a6e', cx + 14, 2, 3, 3);
        b.rect('#ffe9b0', cx - 14, 35, 1, 3);
        b.rect('#ffe9b0', cx + 13, 35, 1, 3);
      },
    }),
  // mid sixties, silver hair combed back, round tinted glasses, a scarf
  kuzumi: () =>
    bust({
      skin: 'warm',
      room: ['#0c1220', '#16263c', '#24485a', '#3f7a7c', '#8fc4a4'],
      rim: '#7af0dc',
      cheek: 13.8,
      jaw: 8.6,
      chin: 47,
      hollow: 0.34,
      neck: 7,
      coat(u, v) {
        const W = ['#0a0a10', '#191822', '#2e2b38', '#4a4552'],
          silk = ['#3a0f1e', '#7a1c30', '#b83a44', '#e87a64'];
        if (v > 5 + abs(u) * 0.1 && abs(u) < 11 - (v - 5) * 0.35)
          return [silk, 0.62 - u * 0.05 + (((u + v * 1.4) | 0) % 5 === 0 ? 0.3 : 0)];
        return suit(W, { open: 3 })(u, v);
      },
      face(b, s, cx, e) {
        brows(b, cx, e - 6, '#b8b4b8', { gap: 3, w: 8, tilt: 0, thick: 2 });
        for (const x of [-10, 10]) b.rect(s[2], cx + x, e + 5, 1, 5);
        for (const [x, y] of [
          [-6, 39],
          [-7, 40],
          [-7, 41],
          [6, 39],
          [7, 40],
          [7, 41],
        ])
          b.dot(cx + x, y, s[2]);
        for (const y of [20, 23]) for (let x = -7; x < 7; x++) if ((x + y) % 5) b.dot(cx + x, y, s[3]);
        mouth(b, cx, 42, 5, '#4a1c20', { smile: 0 });
      },
      hair(u, y, w) {
        const H = ['#2a2a38', '#5a5c6c', '#8e92a0', '#c8ccd2', '#f8f6f0'],
          crown = hypot(u / 15.6, (y - 26) / 15);
        if (crown > 1 || y > 33) return null;
        const line = 16.5 + (u / 9) ** 2 * 0.6 + (abs(u) < 3 ? 1 : 0);
        if (y < line || (abs(u) > w - 2 && y < 32))
          return [H, clamp(0.55 - u * 0.022 + (((u * 1.3 + y * 0.35) | 0) % 3 === 0 ? -0.25 : 0.1))];
        return null;
      },
      over(b, s, cx, e) {
        for (const k of [-1, 1]) {
          const X = cx + k * 7;
          for (let y = -4; y <= 4; y++)
            for (let x = -5; x <= 5; x++) {
              const r = hypot(x, y * 1.15);
              if (r < 5.2 && r > 4.1) b.dot(X + x, e + y, '#e8c06a');
              else if (r <= 4.1) b.dot(X + x, e + y, x + y < -3 ? '#d88a5c' : y < 1 ? '#6a2c2c' : '#8c4434');
            }
          b.rect('#1a0c12', X - 3, e, 6, 1);
          b.rect('#1a0c12', X - 1, e, 2, 2);
        }
        b.rect('#e8c06a', cx - 2, e - 1, 5, 1);
      },
    }),
  // forty, wire frames, everything pressed
  hatano: () =>
    bust({
      room: ['#0c0f1c', '#1a2136', '#2c3c5c', '#4c6a92', '#a8c8e0'],
      rim: '#6ab8ff',
      cheek: 12.4,
      jaw: 6.8,
      chin: 47,
      hollow: 0.5,
      neck: 6,
      coat: suit(['#10141f', '#222b3e', '#3c4a62', '#647890'], { tie: ['#101828', '#28486a', '#6aa0c0'], tieAt: 1.2, open: 3 }),
      face(b, s, cx, e) {
        brows(b, cx, e - 5, '#1a1218', { gap: 3, w: 7, tilt: 2 });
        eyes(b, cx, e, { gap: 4, w: 6, narrow: 1, iris: '#120c14' });
        mouth(b, cx, 42, 4, '#5a2028', {});
        b.dot(cx + 5, 41, '#5a2028'); // half a smile
        b.dot(cx + 6, 40, '#5a2028');
      },
      hair(u, y, w) {
        const crown = hypot(u / 14.2, (y - 25) / 13.4);
        if (crown > 1 || y > 32) return null;
        const line = 17 + (abs(u - 6) / 8) ** 2 * 0.9;
        if (y < line || (abs(u) > w - 1.8 && y < 31))
          return [BLACK, clamp(0.3 - u * 0.01 + (((u * 1.1 + y * 0.8 + 40) | 0) % 5 === 0 ? 0.45 : 0) + (u < -6 ? 0.15 : 0))];
        return null;
      },
      over(b, s, cx, e) {
        for (const k of [-1, 1]) {
          const x0 = cx + k * 7 - 5;
          b.rect('#c8d4e0', x0, e - 3, 10, 1);
          b.rect('#8a98ac', x0, e - 3, 1, 6);
          b.rect('#8a98ac', x0 + 9, e - 3, 1, 6);
          b.rect('#8a98ac', x0 + 1, e + 3, 8, 1);
          for (let i = 0; i < 4; i++) b.dot(x0 + 2 + i, e + 1 - i, 'rgba(220,240,255,.75)'); // a glint
        }
        b.rect('#c8d4e0', cx - 2, e - 2, 4, 1);
      },
    }),
  // thirties, short hair, a driver's cap and dark gloves at the collar
  kei: () =>
    bust({
      room: ['#140f24', '#2a1c44', '#4c2f6c', '#8a4c94', '#f08ab0'],
      rim: '#ff9ad0',
      cheek: 12.6,
      jaw: 6,
      chin: 45,
      neck: 5,
      coat(u, v) {
        const D = ['#0b0a12', '#1b1a28', '#34324a', '#5c5a78'];
        const slope = 6 + abs(u) * 0.34;
        if (v < 4 || v < slope - (abs(u) < 9 ? 4 : 0) || abs(u) > 24 + v * 0.2) return null;
        if (abs(u) < 8.5 && v < 11) return [D, u < 0 ? 0.85 : 0.35]; // a stand-up collar
        if (abs(abs(u) - 5) < 0.8 && v > 12 && v % 5 < 2) return [['#7a5a20', '#ffd27a'], 1];
        return [D, (u < 0 ? 0.5 : 0.18) + (abs(u) < 5 ? 0.12 : 0) - (abs(u) > 0.6 ? 0 : 0.4)];
      },
      face(b, s, cx, e) {
        brows(b, cx, e - 4, '#241420', { gap: 3, w: 7, tilt: 1 });
        eyes(b, cx, e, { gap: 4, w: 6, lash: 1, look: 1, iris: '#1c1430' });
        mouth(b, cx, 40, 3, '#6a2434', { lip: '#c46a64' });
      },
      hair(u, y, w) {
        const H = ['#0a0810', '#1a1424', '#342844', '#6a5080'];
        if (y > 38 || y < 16) return null;
        const side = abs(u) > w - 2.4 - (y < 26 ? 1.5 : 0) && abs(u) < w + 2.2 - Math.max(0, y - 30) * 0.3;
        if (side) return [H, u < 0 ? 0.7 : 0.25];
        if (abs(u) < w + 1 && y < 21 + (((u + 30) | 0) % 5) * 0.7 - (u > 4 ? 1 : 0)) return [H, 0.35 - u * 0.02];
        return null;
      },
      over(b, s, cx) {
        const C = ['#07070e', '#15141f', '#2a283a', '#4a4660'];
        for (let y = 3; y < 21; y++)
          for (let u = -18; u <= 18; u++) {
            const X = cx + u;
            if (y < 14 ? hypot(u / 18, (y - 12) / 9) < 1 : 0) b.tone(C, 0.62 - u * 0.022 - (y - 4) * 0.02, X, y);
            else if (y >= 14 && y < 17 && abs(u) < 15.5) b.tone(C, 0.25 - u * 0.01, X, y);
            else if (y >= 17 && y < 20 - (u / 11) ** 2 * 0.6 && abs(u) < 14) b.tone(C, y < 18 ? 0.95 - abs(u + 5) * 0.06 : 0.1, X, y);
          }
        b.rect('#c8963c', cx - 14, 14, 28, 1);
        b.rect('#ffd27a', cx - 2, 8, 5, 5); // the umbrella badge
        b.rect('#2a1c10', cx, 10, 1, 3);
        b.rect('#2a1c10', cx - 1, 9, 3, 1);
      },
    }),
  // twenty, bleached fringe, a bomber jacket, worried
  shota: () =>
    bust({
      room: ['#101a14', '#1c3a2a', '#2f6a44', '#7ab04c', '#f0e07a'],
      rim: '#a8ff7a',
      cheek: 13,
      jaw: 6.6,
      chin: 45,
      neck: 5.4,
      coat(u, v) {
        const J = ['#2a0e12', '#5c1a20', '#983030', '#d05a44'];
        const slope = 6 + abs(u) * 0.36;
        if (v < slope - (abs(u) < 11 ? 2 : 0) || abs(u) > 25 + v * 0.2) return null;
        if (abs(u) < 5.5 - (v - 8) * 0.1) return [shirt, u < 0 ? 0.85 : 0.4];
        if (abs(u) < 11 - (v - 6) * 0.2) return [['#14101a', '#2c2634', '#4c4456'], (v & 1 ? 0.7 : 0.25) - u * 0.01];
        return [J, (u < 0 ? 0.62 : 0.24) + (abs(u) % 9 < 1 ? -0.2 : 0)];
      },
      face(b, s, cx, e) {
        brows(b, cx, e - 5, '#6a4020', { gap: 3, w: 6, tilt: -2 });
        eyes(b, cx, e, { gap: 4, w: 6, look: -1, iris: '#2c2018' });
        mouth(b, cx, 41, 3, '#6a2830', { smile: -1 });
        b.rect('#fff0e0', cx + 7, 37, 5, 2); // a plaster on the cheek
        b.dot(cx + 9, 37, '#d89a7a');
        b.rect('#bfeaff', cx - 12, 23, 1, 3);
      },
      hair(u, y, w) {
        const H = ['#5a2c14', '#a05c1e', '#dca03a', '#ffdc7a', '#fff4c0'];
        const spike = 5.5 + (((u + 33) * 3) % 8) * 0.55,
          crown = hypot(u / 17.2, (y - 23) / (22.5 - spike));
        if (crown > 1 || y > 34) return null;
        const line = 20 + (((u + 32) * 2) % 7) * 0.8;
        if (y < line || (abs(u) > w - 2.4 && y < 32))
          return [
            y < 14 && noise(u >> 1, 3) > 0.7 ? ['#3a1c10', '#7a4418', '#c08a30'] : H,
            clamp(0.6 - u * 0.022 - ((((u + 40) % 4) | 0) === 0 ? 0.3 : 0)),
          ];
        return null;
      },
    }),
};
const made = {};
/** A fresh canvas with someone's portrait on it */
export function face(who) {
  made[who] ||= FACES[who]();
  return canvas(FACE_W, FACE_H, g => g.drawImage(made[who], 0, 0));
}

/** The Yosame-kai's crest: an umbrella in the rain, in a ring of drops */
export const crest = (ink = '#ffd27a') =>
  canvas(17, 17, g => {
    const b = brush(g);
    for (let x = -6; x <= 6; x++)
      for (let y = 0; y < 6; y++)
        if (hypot(x / 6.4, (y - 5.6) / 5.6) < 1 && !(y === 5 && abs(x) % 4 === 2)) b.dot(8 + x, 3 + y, x % 3 ? ink : '#8a5a2a');
    b.rect(ink, 8, 1, 1, 13);
    b.rect(ink, 9, 14, 2, 1);
    b.rect(ink, 11, 12, 1, 2);
    for (const [x, y] of [
      [2, 11],
      [4, 14],
      [14, 11],
    ])
      b.rect('#7ab8ff', x, y, 1, 2);
  });

/** Last Chorus after midnight: bottles lit from below, a counter, a piano under a lamp, the street behind wet glass */
export const barRoom = () =>
  canvas(320, 180, g => {
    const b = brush(g),
      R = b.rect,
      wall = ['#0d0812', '#1a0e1c', '#2c1524', '#43202a', '#643428', '#94522c'];
    const warm = [
      [150, 40, 90],
      [262, 66, 60],
      [40, 30, 44],
    ];
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 320; x++) {
        let k = 0.1;
        for (const [a, c, r] of warm) k += clamp(1 - hypot(x - a, (y - c) * 1.3) / r) * 0.5;
        if (x % 26 < 1) k -= 0.12; // panelling
        b.tone(wall, k, x, y);
      }
    // the window, left: a wet street with neon out of focus
    R('#160c14', 8, 14, 72, 84);
    const night = ['#090b1c', '#121a38', '#1f2f5c', '#33508c'];
    for (let y = 18; y < 94; y++)
      for (let x = 12; x < 76; x++) {
        const run = noise(x >> 1, 7) > 0.72 ? 0.18 : 0;
        b.tone(night, 0.62 - y / 130 + run * (noise(x >> 1, y >> 3) > 0.4 ? 1 : 0), x, y);
      }
    const glowAt = (cx, cy, rx, ry, c, p = 0.9) => {
      for (let y = -ry; y <= ry; y++)
        for (let x = -rx; x <= rx; x++)
          if (
            (1 - hypot(x / rx, y / ry)) * p + dither(cx + x, cy + y) * 0.7 > 0.24 &&
            cx + x > 11 &&
            cx + x < 76 &&
            cy + y > 17 &&
            cy + y < 94
          )
            b.dot(cx + x, cy + y, c);
    };
    glowAt(28, 38, 7, 13, '#ff4a7e');
    glowAt(56, 32, 9, 6, '#25c8dc');
    glowAt(66, 58, 6, 10, '#ffb84a');
    glowAt(40, 62, 5, 5, '#ff7a4a');
    glowAt(30, 84, 14, 5, '#a83a6a', 0.7);
    glowAt(60, 86, 12, 4, '#2a7a90', 0.7);
    for (let i = 0; i < 46; i++) {
      const x = 12 + ((i * 37) % 64),
        y = 18 + ((i * 53) % 72);
      R(i % 3 ? '#5a78b0' : '#c8dcf4', x, y, 1, 2 + (i % 4));
    }
    R('#2c1820', 43, 16, 2, 80);
    R('#2c1820', 10, 54, 68, 2);
    R('#5a3426', 8, 97, 72, 2);
    // the sign in the window, seen from behind the glass
    // back bar: shelves of bottles with light under them
    R('#120a12', 96, 14, 124, 82);
    for (const [y0, n] of [
      [38, 24],
      [64, 22],
      [90, 25],
    ]) {
      for (let x = 98; x < 218; x++)
        for (let y = y0 - 22; y < y0; y++)
          b.tone(['#160c14', '#3a1a1a', '#7a3c20', '#c87a30', '#ffc466'], 0.72 - (y0 - y) / 26 - abs(x - 158) / 300, x, y);
      let x = 100;
      for (let i = 0; i < n && x < 214; i++) {
        const q = noise(i, y0),
          w = 3 + ((q * 3) | 0),
          h = 10 + ((noise(i, y0 + 3) * 8) | 0),
          [d, l] = [
            ['#5c2410', '#e08a34'],
            ['#123a26', '#48b06a'],
            ['#3a1430', '#c04a7a'],
            ['#1c2c50', '#6aa8e0'],
            ['#4a3410', '#ffd27a'],
            ['#3c3c44', '#d8e4e8'],
          ][(q * 6) | 0];
        R(d, x, y0 - h, w, h);
        R(l, x, y0 - h + 4, 1, h - 5);
        R(d, x + (w >> 1), y0 - h - 3, 1, 3);
        if (w > 3) R('#f0e2c4', x + 1, y0 - h + 6, w - 1, 3);
        x += w + 1 + (noise(i, 9) > 0.7 ? 2 : 0);
      }
      R('#ffcf80', 97, y0, 122, 1);
      R('#5a3020', 97, y0 + 1, 122, 2);
    }
    // record sleeves on the wall
    for (const [x, y, a, c] of [
      [230, 20, '#c8403c', '#ffd8a0'],
      [250, 20, '#1f6a80', '#ffe07a'],
      [230, 40, '#e0b050', '#3a1430'],
      [250, 40, '#2a2440', '#ff8ab0'],
    ]) {
      R('#0c070c', x - 1, y - 1, 17, 17);
      R(a, x, y, 15, 15);
      for (let j = 0; j < 15; j++)
        for (let i = 0; i < 15; i++) if (hypot(i - 9, j - 8) < 4.5 && hypot(i - 9, j - 8) > 2) b.dot(x + i, y + j, c);
      R(c, x + 1, y + 13, 3, 1);
    }
    // the upright piano and its lamp
    for (let y = 72; y < 128; y++)
      for (let x = 246; x < 312; x++) b.tone(['#07050a', '#130c14', '#2a1820', '#50302a'], 0.75 - (y - 72) / 60 - (x - 246) / 160, x, y);
    R('#7a4a30', 244, 70, 70, 2);
    R('#0c070c', 240, 96, 76, 6);
    for (let x = 242; x < 314; x += 3) {
      R('#fff0d8', x, 96, 2, 3);
      if ((x / 3) % 7 !== 3) R('#120c14', x + 1, 96, 1, 2);
    }
    R('#d89a4a', 292, 58, 1, 12);
    R('#2f8a5a', 284, 54, 16, 4);
    R('#ffe9a8', 286, 58, 12, 1);
    for (let i = 0; i < 26; i++)
      for (let k = -i / 2 - 6; k < i / 2 + 6; k++)
        if (dither(292 + k, 59 + i) > 0.1 + i * 0.012) b.dot((292 + k) | 0, 59 + i, i > 12 ? '#94522c' : '#e0a050');
    // a double bass leaning in the corner
    for (let y = 60; y < 128; y++)
      for (let x = 222; x < 244; x++) {
        const w = y < 92 ? 6.5 - ((y - 84) / 10) ** 2 * 2 + (y > 82 ? 1 : -9) : 9.5 - ((y - 112) / 15) ** 2 * 3;
        if (abs(x - 232) < w) b.tone(['#2a100c', '#5c2414', '#a04a20', '#e08a40'], 0.8 - (x - 222) / 26, x, y);
      }
    R('#160a0a', 231, 44, 2, 70);
    R('#a04a20', 230, 42, 4, 5);
    R('#0c0608', 228, 100, 1, 8);
    R('#0c0608', 236, 100, 1, 8);
    // the counter, polished, with the bottles in it
    for (let y = 128; y < 180; y++)
      for (let x = 0; x < 320; x++) {
        const edge = y < 131;
        b.tone(
          ['#0a060c', '#180c14', '#2c141a', '#54281e', '#8a4a28', '#d08a44'],
          edge
            ? 0.86 - abs(x - 170) / 400
            : 0.42 - (y - 131) / 120 + clamp(1 - abs(x - 158) / 80) * 0.24 * (noise(x >> 2, 1) > 0.4 ? 1 : 0.4) - (y > 158 ? 0.16 : 0),
          x,
          y,
        );
      }
    // a glass, an ashtray without smoke, a record on the player
    R('#ffe0a0', 118, 116, 1, 12);
    R('#ffe0a0', 127, 116, 1, 12);
    R('#d0782c', 119, 121, 8, 6);
    R('#ffc466', 121, 119, 4, 4);
    R('#fff4d8', 119, 127, 8, 1);
    R('#1a1018', 176, 121, 34, 8);
    R('#4a2a24', 176, 121, 34, 1);
    for (let x = 0; x < 26; x++) R(x > 10 && x < 16 ? '#d8403c' : '#0a080c', 179 + x, 119, 1, 2);
    R('#c8ccd2', 204, 112, 1, 8);
    R('#c8ccd2', 198, 118, 7, 1);
    // stools
    for (const x of [60, 104, 214, 262]) {
      R('#0a060a', x - 1, 160, 26, 6);
      R('#8a2430', x, 158, 24, 5);
      R('#d84a4a', x + 2, 158, 12, 1);
      R('#c8a060', x + 11, 166, 2, 14);
    }
    // hanging lamps over the counter
    for (const x of [112, 160, 208]) {
      R('#0a060a', x, 0, 1, 16);
      R('#b83a34', x - 7, 16, 15, 4);
      R('#e8705a', x - 5, 14, 11, 2);
      R('#fff0c0', x - 5, 20, 11, 1);
    }
  });
