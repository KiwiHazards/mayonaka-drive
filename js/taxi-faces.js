// Night taxi's portraits: the eight regulars and four strangers, painted like the bar's (faces.js) from a few numbers each.
import { canvas } from './pixels.js';
import { bust, eyes, brows, mouth, suit, FACE_W, FACE_H } from './faces.js';

const { abs, hypot } = Math,
  clamp = x => Math.max(0, Math.min(1, x));
const ROOMS = {
  amber: ['#1c0d1c', '#40162a', '#7a2c34', '#b8583a', '#eca050'],
  blue: ['#0c0f1c', '#1a2136', '#2c3c5c', '#4c6a92', '#a8c8e0'],
  green: ['#0c1220', '#16263c', '#24485a', '#3f7a7c', '#8fc4a4'],
  violet: ['#140f24', '#2a1c44', '#4c2f6c', '#8a4c94', '#f08ab0'],
};
const HAIR = {
  black: ['#08060c', '#14111c', '#241d2e', '#3b3046', '#5b4a63'],
  brown: ['#0c070e', '#241216', '#44242a', '#70423a', '#a86a4c'],
  silver: ['#2a2a38', '#5a5c6c', '#8e92a0', '#c8ccd2', '#f8f6f0'],
};
export const CLOTH = {
  navy: ['#0e1430', '#1b2752', '#2f4480', '#5876b8'],
  wine: ['#2a0f1c', '#6c1f34', '#a83a4a', '#d8646a'],
  olive: ['#131a12', '#2a3822', '#4a5c32', '#7a8a4c'],
  cream: ['#5c4a40', '#9a8470', '#d6c2a4', '#fff0d4'],
  charcoal: ['#10141f', '#222b3e', '#3c4a62', '#647890'],
};
/** hair: short, long, bun, bob, thin, cap. cut: what shows of the clothes */
const LOOKS = {
  tanabe: {
    room: 'blue',
    hair: ['short', 'black'],
    coat: suit(CLOTH.charcoal, { tie: ['#3a0f1e', '#8a2430', '#d8646a'], open: 3 }),
    tired: 1,
  },
  fumi: { room: 'amber', hair: ['bun', 'silver'], coat: ['wine', 'cream'], skin: 'warm', glasses: true, old: true, smile: 1 },
  hina: { room: 'green', hair: ['bob', 'brown'], coat: ['cream', 'olive'], band: '#e85a6a', smile: 1, young: true },
  sota: { room: 'violet', hair: ['mop', 'black'], coat: ['olive', 'charcoal'], young: true },
  okuda: { room: 'amber', hair: ['cap', 'silver'], coat: ['navy', 'cream'], skin: 'warm', old: true },
  kumiko: { room: 'violet', hair: ['long', 'black'], coat: ['charcoal', 'wine'], shades: true, lip: '#d8364a' },
  mariko: { room: 'blue', hair: ['bob', 'black'], coat: ['cream', 'navy'], tired: 1, lip: '#c46a64' },
  kenji: {
    room: 'green',
    hair: ['short', 'brown'],
    coat: suit(CLOTH.navy, { tie: ['#5c4a20', '#b89a4a', '#ffe0a0'], open: 3 }),
    young: true,
  },
  p0: { room: 'amber', hair: ['short', 'black'], coat: ['olive', 'cream'] },
  p1: { room: 'violet', hair: ['long', 'brown'], coat: ['wine', 'cream'], lip: '#c43a54', smile: 1 },
  p2: { room: 'blue', hair: ['thin', 'silver'], coat: suit(CLOTH.olive, { open: 3 }), glasses: true, old: true },
  p3: { room: 'green', hair: ['mop', 'brown'], coat: ['charcoal', 'olive'], young: true },
};

export function paint(o) {
  const [style, colour] = o.hair,
    H = HAIR[colour];
  const coat =
    typeof o.coat === 'function'
      ? o.coat
      : (u, v) => {
          const [a, b] = o.coat,
            slope = 6 + abs(u) * 0.35;
          if (v < slope - (abs(u) < 8 ? 2 : 0) || abs(u) > 24 + v * 0.2) return null;
          if (abs(u) < 9 - (v - 6) * 0.35) return [CLOTH[b], u < 0 ? 0.85 : 0.45];
          return [CLOTH[a], (u < 0 ? 0.6 : 0.24) + (abs(abs(u) - 11) < 1 ? 0.2 : 0)];
        };
  return bust({
    room: ROOMS[o.room],
    rim: '#ff9ad0',
    skin: o.skin || 'pale',
    cheek: o.young ? 12.6 : 13.2,
    jaw: o.young ? 6.2 : 7.6,
    chin: o.young ? 45 : 46,
    hollow: o.old ? 0.35 : 0,
    neck: 5.6,
    coat,
    face(b, s, cx, e) {
      brows(b, cx, e - 5, colour === 'silver' ? '#8a8a94' : '#24141c', { gap: 3, w: 7, tilt: o.tired ? -1 : 1 });
      eyes(b, cx, e, { gap: 4, w: 6, narrow: o.old || o.tired ? 1 : 0, look: o.tired ? 0 : 1 });
      if (o.tired) for (const k of [-9, 4]) b.rect(s[2], cx + k, e + 4, 5, 1);
      if (o.old)
        for (const [x, y] of [
          [-6, 39],
          [-7, 40],
          [6, 39],
          [7, 40],
        ])
          b.dot(cx + x, y, s[2]);
      mouth(b, cx, 41, 4, '#6a2430', { smile: o.smile || 0, lip: o.lip });
    },
    hair(u, y, w) {
      const crown = hypot(u / (style === 'mop' ? 16 : 14.8), (y - 25) / (style === 'mop' ? 15 : 13.6)),
        shine = [H, clamp(0.34 - u * 0.016 + (((u * 1.2 + y * 0.7 + 60) | 0) % 5 === 0 ? 0.34 : 0))],
        line = style === 'thin' ? 15 : style === 'bob' || style === 'mop' ? 20 : 17.5,
        side = abs(u) > w - 2.2;
      if (style === 'bun' && hypot((u - 2) / 8, (y - 8) / 6) < 1) return shine;
      if ((style === 'long' && y > 22 && y < 56) || (style === 'bob' && y > 22 && y < 43)) {
        const wide = style === 'long' ? 16 - Math.max(0, y - 44) * 0.3 : 15.5;
        if (abs(u) < wide && abs(u) > (y > 46 ? 9 : w - 2.5)) return shine;
      }
      if (crown > 1 || y > 33) return null;
      if (style === 'thin') return (side || y < line) && y < 31 && (y > 19 || (u + y) % 3 < 1) ? shine : null;
      return y < line + (u / 10) ** 2 * 1.4 || (side && y < 32) ? shine : null;
    },
    over(b, s, cx, e) {
      if (style === 'cap') {
        const D = '#141a34';
        b.rect(D, cx - 13, 10, 27, 7);
        b.rect('#2f4480', cx - 11, 9, 23, 2);
        b.rect('#e8c06a', cx - 13, 16, 27, 1);
        b.rect('#05050a', cx - 14, 17, 29, 3);
        b.rect('#e8c06a', cx - 1, 12, 3, 3);
      }
      if (o.band) {
        b.rect(o.band, cx - 14, 18, 29, 3);
        b.rect('#ffffff', cx - 8, 19, 2, 1);
        b.rect('#ffffff', cx + 6, 19, 2, 1);
      }
      if (o.glasses || o.shades)
        for (const k of [-1, 1]) {
          const x0 = cx + k * 7 - 5;
          b.rect('#e8c06a', x0, e - 3, 10, 1);
          b.rect('#e8c06a', x0, e - 3, 1, 6);
          b.rect('#e8c06a', x0 + 9, e - 3, 1, 6);
          b.rect('#e8c06a', x0 + 1, e + 3, 8, 1);
          if (o.shades) {
            b.rect('#1a0c1c', x0 + 1, e - 2, 8, 5);
            for (let i = 0; i < 3; i++) b.dot(x0 + 2 + i, e - i, '#c890c0');
          }
          b.rect('#e8c06a', cx - 2, e - 2, 4, 1);
        }
    },
  });
}
export const FACE_IDS = Object.keys(LOOKS);
const made = {};
/** A fresh canvas with a passenger's portrait */
export function taxiFace(id) {
  made[id] ||= paint(LOOKS[id]);
  const c = canvas(FACE_W, FACE_H, g => g.drawImage(made[id], 0, 0));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
