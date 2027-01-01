// Portraits of the whole crew (js/crew.js): most are the night cups' (js/cup-faces.js), the four who drive in none are painted here the same way.
import { canvas } from './pixels.js';
import { suit, FACE_W, FACE_H } from './faces.js';
import { paint, CLOTH } from './taxi-faces.js';
import { CUP_FACES, cupFace } from './cup-faces.js';

const LOOKS = {
  ginji: { room: 'amber', hair: ['short', 'black'], coat: ['wine', 'cream'], skin: 'warm', smile: 1, band: '#d8dfe8' },
  tomo: { room: 'green', hair: ['mop', 'brown'], coat: suit(CLOTH.cream, { open: 3 }), glasses: true, young: true },
  kiko: { room: 'blue', hair: ['bob', 'brown'], coat: ['navy', 'wine'], glasses: true, lip: '#c43a54', smile: 1 },
  rei: { room: 'violet', hair: ['long', 'black'], coat: suit(CLOTH.charcoal, { open: 2 }), shades: true, lip: '#a83a4a' },
};
const made = {};
/** A fresh canvas, FACE_W by FACE_H */
export function portrait(id) {
  if (CUP_FACES.includes(id)) return cupFace(id);
  made[id] ||= paint(LOOKS[id]);
  const c = canvas(FACE_W, FACE_H, g => g.drawImage(made[id], 0, 0));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
/** Only the head, 36 by 36, for the button on the road */
export function mini(id) {
  const from = portrait(id),
    c = canvas(36, 36, g => g.drawImage(from, 11, 11, 36, 36, 0, 0, 36, 36));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
