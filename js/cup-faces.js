// Portraits of the rivals who race in the night cups, painted like the night taxi's passengers from a few numbers each.
import { canvas } from './pixels.js';
import { suit, FACE_W, FACE_H } from './faces.js';
import { paint, CLOTH } from './taxi-faces.js';

const TIE = ['#3a0f1e', '#8a2430', '#d8646a'];
const LOOKS = {
  riku: { room: 'green', hair: ['mop', 'brown'], coat: ['olive', 'cream'], young: true, smile: 1 },
  taichi: { room: 'amber', hair: ['short', 'black'], coat: ['navy', 'cream'], skin: 'warm', band: '#e8e2d0', smile: 1 },
  saeko: { room: 'blue', hair: ['bob', 'black'], coat: ['cream', 'navy'], tired: 1, lip: '#c46a64' },
  nao: { room: 'green', hair: ['bun', 'brown'], coat: ['cream', 'wine'], smile: 1 },
  mari: { room: 'violet', hair: ['long', 'black'], coat: ['wine', 'charcoal'], lip: '#d8364a' },
  hideo: { room: 'amber', hair: ['cap', 'silver'], coat: ['navy', 'cream'], skin: 'warm', old: true },
  gen: { room: 'blue', hair: ['short', 'silver'], coat: suit(CLOTH.olive, { open: 3 }), skin: 'warm', old: true, smile: 1 },
  yuki: { room: 'violet', hair: ['bob', 'silver'], coat: ['charcoal', 'cream'], young: true, lip: '#c43a54' },
  jun: { room: 'violet', hair: ['mop', 'black'], coat: ['charcoal', 'wine'], glasses: true, young: true },
  kaoru: {
    room: 'amber',
    hair: ['bob', 'black'],
    coat: suit(CLOTH.charcoal, { tie: ['#08060c', '#1c1626', '#3b3046'], open: 3 }),
    lip: '#a83a4a',
  },
  shin: { room: 'blue', hair: ['short', 'black'], coat: ['cream', 'navy'], glasses: true },
  emi: { room: 'blue', hair: ['long', 'brown'], coat: ['navy', 'cream'], lip: '#c46a64', smile: 1 },
  tetsuya: { room: 'amber', hair: ['short', 'brown'], coat: ['olive', 'charcoal'], skin: 'warm', tired: 1 },
  sayo: { room: 'violet', hair: ['long', 'silver'], coat: suit(CLOTH.wine, { tie: TIE, open: 3 }), lip: '#d8364a' },
  haruka: { room: 'green', hair: ['bun', 'black'], coat: ['navy', 'olive'], young: true },
  isao: { room: 'amber', hair: ['short', 'silver'], coat: ['olive', 'cream'], skin: 'warm', old: true, glasses: true, tired: 1 },
  chiaki: { room: 'violet', hair: ['bun', 'black'], coat: ['wine', 'cream'], lip: '#b8324a', tired: 1 },
  kuga: { room: 'blue', hair: ['short', 'silver'], coat: ['charcoal', 'cream'], old: true, glasses: true },
  natsuki: { room: 'green', hair: ['bob', 'brown'], coat: ['wine', 'charcoal'], skin: 'warm', band: '#e8e2d0', young: true },
};
export const CUP_FACES = Object.keys(LOOKS);
const made = {};
/** A fresh canvas with a rival's portrait */
export function cupFace(id) {
  made[id] ||= paint(LOOKS[id]);
  const c = canvas(FACE_W, FACE_H, g => g.drawImage(made[id], 0, 0));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
