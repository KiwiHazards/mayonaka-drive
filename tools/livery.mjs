// node tools/livery.mjs : custom paint without a browser (js/livery.js). Designs and codes there and back, broken codes,
// the save (only what is on the car is kept, a broken design costs nothing) and where paint lands. Exits with 1.
import * as L from '../js/livery.js';
import { STICKERS } from '../js/stickers.js';
import { Career } from '../js/career.js';

let bad = 0;
const say = (ok, text) => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
};
let seed = 11;
const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
const item = () => ({ view: rnd(3), u: rnd(256), v: rnd(256), size: rnd(L.SIZES.length), turn: rnd(16) });
const random = () => {
  const d = L.blank();
  d.two = [rnd(L.TWO.length), rnd(16)];
  d.stripe = [rnd(L.STRIPES.length), rnd(16)];
  if (rnd(2)) d.num = { ...item(), n: rnd(1000), style: rnd(3), col: rnd(16), view: rnd(2) * 2 };
  for (let i = rnd(7); i > 0; i--) d.st.push({ ...item(), id: rnd(STICKERS.length), flip: rnd(2), col: rnd(17) });
  return d;
};

say(
  STICKERS.filter(s => !s.prize).length === 40 && STICKERS.length === 44 && new Set(STICKERS.map(s => s.name)).size === 44,
  `${STICKERS.length} stickers, forty on the sheet, one from js/wanted.js and three from js/fanclub.js, names all differ`,
);
say(
  L.PRESETS.length === 12 && L.PRESETS.every(p => p.d && L.unpack(p.d)) && new Set(L.PRESETS.map(p => p.d.join())).size === 12,
  `${L.PRESETS.length} ready-made designs, all readable and all different`,
);

const codes = [],
  lists = [];
let back = 0,
  tried = 0,
  longest = 0;
for (let i = 0; i < 3000; i++) {
  const a = i < 12 ? L.PRESETS[i].d : L.pack(random());
  if (!a) continue;
  tried++;
  const code = L.encode(a);
  longest = Math.max(longest, code.length);
  if (L.decode(code)?.join() === a.join() && L.decode(' ' + code.toLowerCase().replace(/-/g, ' ') + '\n')?.join() === a.join()) back++;
  codes.push(code);
  lists.push(a);
}
say(back === tried, `${back} of ${tried} designs come back from their code, also in small letters with spaces; longest ${longest} characters`);

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ',
  norm = t => t.toUpperCase().replace(/[\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
let broken = 0,
  refused = 0,
  threw = 0;
while (broken < 1000) {
  const c = codes[rnd(codes.length)],
    at = 3 + rnd(c.length - 3),
    ch = ABC[rnd(32)],
    text = [
      () => c.slice(0, at) + ch + c.slice(at + 1),
      () => c.slice(0, at),
      () => c + ch,
      () => c.slice(0, at) + ch + c.slice(at),
      () => c.slice(0, at) + c.slice(at + 1),
      () => 'YK-' + Array.from({ length: rnd(120) }, () => ABC[rnd(32)]).join(''),
      () => Array.from({ length: rnd(200) }, () => String.fromCharCode(1 + rnd(20000))).join(''),
      () => c.slice(0, at) + '!' + c.slice(at),
      () => 'ZZ' + c.slice(2),
      () => c + c,
    ][broken % 10]();
  if (norm(text) === norm(c)) continue;
  broken++;
  try {
    if (L.decode(text) === null) refused++;
  } catch {
    threw++;
  }
}
say(refused === 1000 && !threw, `${refused} of 1000 broken codes refused, ${threw} threw`);
say(
  [null, undefined, 5, {}, [], 'YK', ''].every(x => L.decode(x) === null),
  'things that are not text are refused',
);

let junk = 0;
for (let i = 0; i < 20000; i++) {
  const a = i % 2 ? Array.from({ length: rnd(60) }, () => rnd(300) - 20) : [...(L.pack(random()) || [0])];
  if (i % 2 === 0) a[rnd(a.length)] = [-1, 999999, 1.5, '1', null, NaN][rnd(6)];
  const c = L.cleanDesign(a);
  if (c && !L.unpack(c)) junk++;
}
say(!junk, '20,000 spoilt lists: none becomes a design that cannot be read');

// the save
const make = design => new Career({ cars: { momo: { design }, tsubame: {} }, current: 'momo' });
const good = L.PRESETS[0].d;
say(make(good).state.cars.momo.design.join() === good.join(), 'a design is kept with its car');
say(
  [undefined, null, 'x', [1, 2, 3], [...good, 0], { length: 9 }, [0, 0, 0, 0, 0, 0]].every(
    d => !('design' in make(d).state.cars.momo),
  ),
  'no key for no design or a broken one',
);
const c = make(good),
  cash = c.state.cash;
say(!('design' in c.state.cars.tsubame) && !c.worn('tsubame')?.design && c.worn('momo').design === c.state.cars.momo.design, 'worn() hands it to the car that has it only');
say(c.setDesign('momo', L.PRESETS[3].d).ok && c.state.cash === cash, 'painting costs nothing');
say(!c.setDesign('momo', [9, 9]).ok && c.state.cars.momo.design.join() === L.PRESETS[3].d.join(), 'a broken design changes nothing');
say(c.setDesign('momo', null).ok && !('design' in c.state.cars.momo), 'taking it off removes the key');
say(!c.setDesign('raiden', good).ok, 'not on a car you do not own');
const again = new Career(JSON.stringify(make(good)));
say(again.state.cars.momo.design.join() === good.join(), 'there and back through a saved string');

// exactly what was saved comes back after loading, twice over, and a design changes nothing else in the save
// (the lists are random: some hold the sticker or the two-tone that a wanted level gives, js/wanted.js, or a sponsor's deal, js/fanclub.js, so this driver has them all)
const wanted = { total: 10000000, n: 1, best: [] },
  top = () => new Career({ cars: { momo: {}, tsubame: {} }, current: 'momo', wanted, fanclub: { paid: ['stardust', 'kazahana', 'hinode'] } });
const bare = JSON.stringify(top().state);
let same = 0,
  alone = 0,
  prizes = 0,
  kept = 0;
for (const d of lists) {
  if (L.prizeIn(d) || L.firmsIn(d).length) {
    prizes++;
    const none = make(undefined);
    if (!none.setDesign('momo', d).ok && !('design' in none.state.cars.momo)) kept++;
  }
  const one = top();
  one.setDesign('momo', d);
  const saved = JSON.stringify(one.state),
    twice = JSON.stringify(new Career(JSON.stringify(new Career(saved).state)).state);
  if (twice === saved && JSON.parse(twice).cars.momo.design.join() === d.join()) same++;
  one.setDesign('momo', null);
  if (JSON.stringify(one.state) === bare) alone++;
}
say(same === lists.length, `${same} of ${lists.length} saves with a design load back exactly as written`);
say(alone === lists.length, `${alone} of ${lists.length} saves are as before once the design is taken off`);
say(prizes > 0 && kept === prizes, `${kept} of ${prizes} designs with a prize in them are refused without what gives it`);

// where paint lands: a car of the usual shape
const S = {
  g: { zt: [-0.1, 0.8], zb: [-0.75, 1.37], xt: () => 0.58 },
  W: () => 0.84,
  Y: () => 0.92,
  C: () => 0.72,
};
const px = (out, x, y) => out[y * 512 + x],
  none = () => ({ w: 8, h: 8, px: new Uint8Array(64).map((_, i) => (i % 8 < 4 ? 1 : 2)) }); // left half main, right half white
const count = (out, y0, y1) => out.subarray(y0 * 512, y1 * 512).reduce((a, v) => a + (v ? 1 : 0), 0);
let out = L.paint(L.unpack(L.pack({ ...L.blank(), st: [{ id: 0, view: 0, u: 128, v: 128, size: 2, turn: 0, flip: 0, col: 3 }] })), S, undefined, none);
say(count(out, 0, 128) === 64 && !count(out, 128, 512), 'a sticker on the left is on the left only');
say(px(out, 255, 64) !== px(out, 259, 64), 'and it is not flat: left half and right half differ');
out = L.paint(L.unpack(L.pack({ ...L.blank(), st: [{ id: 0, view: 2, u: 128, v: 52, size: 2, turn: 0, flip: 0, col: 3 }] })), S, undefined, none);
say(count(out, 256, 448) === 64 && !count(out, 0, 256) && !count(out, 448, 512), 'a sticker on top is on top only');
out = L.paint({ ...L.blank(), num: { n: 7, style: 0, col: 2, view: 0, u: 122, v: 150, size: 3, turn: 0 } }, S);
say(count(out, 0, 128) > 100 && count(out, 0, 128) === count(out, 128, 256), 'a number on the doors is on both of them');
for (let two = 0; two < L.TWO.length; two++)
  for (let stripe = 0; stripe < L.STRIPES.length; stripe++) out = L.paint({ ...L.blank(), two: [two, 4], stripe: [stripe, 2] }, S, out);
out = L.paint(L.blank(), S, out);
say(!out.some(v => v), 'every two-tone and stripe paints; no design paints nothing');
say(
  [0, 5, 88, 999].every(n => [0, 1, 2].every(s => L.numberRaster(n, s).px.some(v => v))),
  'numbers draw in every style',
);
process.exit(bad ? 1 : 0);
