// What the mechanic does (修理): what is broken on a car, what each repair costs, the truck that fetches a wreck. Pure data and money (Node
// too). The screen is `mechanic` in js/menu.js, the wreck itself `tow` in js/campaign.js.
//
// A car's damage in free roam is kept with the car: `state.cars[id].harm`, one whole number of per cent for each of PARTS (js/harm.js; a list from before there were eighteen is filled up with 0), and only
// while there is some. What an event does to a car stays in the event.
import { PARTS, NAMES, whole, settle } from './harm.js';

export const BODY = ['front', 'rear', 'left', 'right']; // the bodywork: dents, glass, bumpers and lamps are drawn from these (js/dents.js)
const OLD = 14, // parts in the lists of older saves
  DEAR = { engine: 1, frame: 1, gearbox: 0.5, tank: 0.4, wires: 0.3, front: 0.3, rear: 0.3, left: 0.25, right: 0.25 }, // the other parts: 0.35
  TOWED = 65, // the truck's driver gets a wreck running again, no better than this
  TOW = [0.1, 10000]; // what the truck costs: a tenth of your money, and never more than this

/** Damage as it is saved, or null when there is none. h: a car's `harm` */
export function pack(h) {
  const list = PARTS.map(p => {
    const n = Math.round(Math.min(1, Math.max(0, h[p] || 0)) * 100);
    return BODY.includes(p) ? n : Math.min(h.out ? TOWED : 95, n);
  });
  return list.some(n => n > 0) ? list : null;
}
/** The same back into a car's `harm` */
export function unpack(list, h) {
  whole(h);
  list?.forEach((n, i) => (h[PARTS[i]] = n / 100));
  h.lit = h.tank; // old damage does not catch fire at once
  return settle(h);
}
/** The saved field made safe, or null */
export const cleanHarm = raw =>
  Array.isArray(raw) &&
  (raw.length === PARTS.length || raw.length === OLD) &&
  raw.every(n => Number.isInteger(n) && n >= 0 && n <= 100) &&
  raw.some(n => n > 0)
    ? PARTS.map((_, i) => raw[i] ?? 0)
    : null;

/** What a new part costs for a car of this price, before the damage is counted */
const base = price => Math.min(80000, Math.max(5000, (price || 5e6) * 0.01));
/** [{ part, n: per cent, cost, body }], what matters most first */
/** share: of the usual price (js/perks.js `repair`) */
export const bill = (car, price, share = 1) =>
  PARTS.map((part, i) => ({ part, n: car?.harm?.[i] || 0, body: BODY.includes(part) }))
    .filter(x => x.n > 0)
    .map(x => ({ ...x, cost: Math.max(500, Math.round((base(price) * (DEAR[x.part] || 0.35) * x.n * share) / 100 / 500) * 500) }))
    .sort((a, b) => a.body - b.body || b.cost - a.cost);
export const total = list => list.reduce((a, x) => a + x.cost, 0);
/** These parts are as new. The money is paid by js/career.js */
export function mended(car, parts) {
  for (const p of parts) car.harm[PARTS.indexOf(p)] = 0;
  if (!car.harm.some(n => n > 0)) delete car.harm;
}
/** What the truck costs somebody with this much money: nobody is left with nothing */
export const towFee = cash => Math.floor(Math.min(TOW[1], Math.max(0, cash) * TOW[0]) / 100) * 100;

const PANEL = [
  [92, 'The bumper is off'],
  [72, 'Glass gone, bumper hanging'],
  [55, 'The bumper hangs'],
  [35, 'Cracked glass and dents'],
  [0, 'Scratches and dents'],
];
const SIDE = [
  [72, 'The window is out'],
  [35, 'Cracked glass and dents'],
  [0, 'Scratches and dents'],
];
const DOES = {
  engine: 'Less power. Badly hurt, it misfires and loses oil.',
  frame: 'The car sits crooked and grips less.',
  cooler: 'The engine runs hot when you stay on the gas.',
  gearbox: 'Slow shifts. Badly hurt, it slips and loses top gear.',
  brakes: 'Longer stops. They get hot and pull to one side.',
  steering: 'Loose and crooked. The wheels turn in less.',
  damper: 'The tyres skip over the road. Less grip at speed.',
  shaft: 'Eats power and hums at speed. It tugs to one side on the gas.',
  tank: 'Leaks fuel, and starves the engine in hard corners. With a broken engine it can catch fire.',
  wires: 'The engine cuts out for a moment, and the lamps with it.',
};
/** What is wrong, in one line */
export const says = ({ part, n }) =>
  BODY.includes(part)
    ? (part === 'front' || part === 'rear' ? PANEL : SIDE).find(([from]) => n > from || !from)[1] + '. A little slower at the top.'
    : (DOES[part] ?? 'It drags, shakes, and goes flat in time.');
export const nameOf = part => NAMES[part];
