// Three cars nobody sells: what they are, how they are earned and the extreme modifications only they take. Data and rules only,
// no DOM and no three.js. The bodies are in mythcars.js, the screens in myths-ui.js.
//
// They go past class X: YY, then ZZ, each with two digits. No other car can get there. Trials are read from the save itself, so
// nothing is stored for them and an older save has its share. When all of a car's trials are done its keeper asks for a duel (an
// event of career.js with `myth`); winning it is the only way to own the car. They cannot be bought, sold or put up as a stake.
import { DONE, FINDS } from './finds.js';

export const MOD_IDS = ['m1', 'm2', 'm3', 'm4'];
/** What a modification does. kw and kg multiply; the rest is added (top in km/h, nitro in seconds) */
const mod = (name, jp, price, desc, fx) => ({ name, jp, price, desc, fx });
/** text: what to do. have(s): how far a save has come, need: how far it must */
const trial = (name, jp, text, need, have, unit = '') => ({ name, jp, text, need, have, unit });
const count = (o, f) => Object.values(o || {}).filter(f).length,
  golds = s => count(s.done, d => d.medal === 'gold'),
  battles = s => Object.values(s.rec || {}).reduce((a, r) => a + (r[0] || 0), 0),
  restored = s => FINDS.filter(f => s.finds?.at[f.id] === DONE).length;
let TRAPS = [];
const stars = s => TRAPS.reduce((a, t) => a + t.stars.filter(v => (s.traps?.[t.id] || 0) >= v).length, 0);
/** career.js hands over its speed traps, which it cannot be asked for here */
export const useTraps = t => (TRAPS = t);

const stats = (kw, kg, grip, drive, top, o) => ({ kw, kg, grip, drive, top, price: 0, ...o });
export const MYTHS = [
  {
    id: 'shuten',
    name: 'Ginza Shuten',
    jp: '銀座 酒呑',
    paint: { name: 'Oni lacquer', hex: '#8e0a12', lit: '#a80d16' },
    rim: 'Gold barrel wheels',
    chapter: 3,
    event: 'myth1',
    keeper: 'domon',
    line: 'A works racer that a street gang got to first. It was built to race for a whole day in France, and it has never left Japan.',
    rumour: 'He drinks with anyone who can keep up. Four cups, then he lets you race for the bottle.',
    trials: [
      trial('First cup', '一献', 'Shake off the police', 10, s => s.stats.escapes, 'times'),
      trial('Second cup', '二献', 'Score in one slide or drift event', 5000, s => s.stats.driftBest, 'points'),
      trial('Third cup', '三献', 'Win highway battles', 8, battles, 'wins'),
      trial('Fourth cup', '四献', 'Chain skill points', 12000, s => s.stats.skillBest, 'points'),
    ],
    price: 60000000,
    stats: stats(880, 1150, 1.9, 'rwd', 400, {
      drag: 0.37,
      aero: 1.5,
      brake: 1.78,
      steer: 1.12,
      slide: 0.8,
      turbo: 0.55,
      redline: 9000,
      nitro: 4,
      shift: 0.12,
      voice: 'rotary',
    }),
    mods: [
      mod('Barrel blower', '大樽', 7000000, 'Eight open trumpets and a supercharger through the bonnet. You look round it.', {
        kw: 1.28,
        top: 10,
      }),
      mod('Demon face', '鬼面', 6000000, 'Tusks, horns, a chin like a shovel, and flares on the flares.', { grip: 0.12, brake: 0.09 }),
      mod('Sky pipes', '天突き', 5000000, 'Six bamboo-cut pipes, taller than the roof. The police can see them from the next ward.', {
        kw: 1.08,
        top: 12,
        nitro: 2.5,
      }),
      mod('Mountain wing', '大江山', 6000000, 'Two storeys of wing on the boot lid.', { grip: 0.05, aero: 0.4, brake: 0.1 }),
    ],
  },
  {
    id: 'hannya',
    name: 'Aoyama Hannya',
    jp: '青山 般若',
    paint: { name: 'Mask white', hex: '#e9dfcb', lit: '#efe6d2' },
    rim: 'Claw wheels',
    chapter: 4,
    event: 'myth2',
    keeper: 'kiyo',
    line: 'One mask maker, one engineer, one winter. From the front it is furious. From behind, in the rain, it looks sad.',
    rumour: 'It only shows its face to somebody who already frightens the city a little.',
    trials: [
      trial('The stare', '睨み', 'Reach', 330, s => s.stats.topKmh, 'km/h'),
      trial('The horns', '角', 'Earn stars at speed traps', 20, stars, 'stars'),
      trial('The gold teeth', '金の歯', 'Win gold medals', 20, golds, 'golds'),
      trial('The carver’s hand', '面打ち', 'Restore barn finds', 2, restored, 'cars'),
    ],
    price: 90000000,
    stats: stats(960, 1060, 2.02, 'rwd', 412, {
      drag: 0.34,
      aero: 1.7,
      brake: 1.86,
      steer: 1.18,
      slide: 0.45,
      turbo: 0.3,
      redline: 10000,
      nitro: 4.5,
      shift: 0.1,
      voice: 'vee',
    }),
    mods: [
      mod('Twin hearts', '双心', 10000000, 'A second bank of cylinders, out in the open and red hot. Sixteen pipes.', {
        kw: 1.27,
        top: 10,
      }),
      mod('Full mask', '本面', 9000000, 'Horns twice as long, a jaw full of teeth and a red tongue on the road.', {
        grip: 0.11,
        brake: 0.08,
      }),
      mod('Iron wings', '鉄翼', 9000000, 'A wing hung from above and two fins that run off the back of the car.', {
        grip: 0.06,
        aero: 0.5,
        brake: 0.1,
      }),
      mod('The grudge', '怨', 11000000, 'The white paint has cracked, and something behind it is still burning.', {
        kw: 1.09,
        top: 10,
        nitro: 2.5,
      }),
    ],
  },
  {
    id: 'kaguya',
    name: 'Musashi Kaguya',
    jp: '武蔵 輝夜',
    paint: { name: 'Moonlit silk', hex: '#c9d3f2', lit: '#d6defa' },
    rim: 'Moon discs',
    chapter: 5,
    event: 'myth3',
    keeper: 'teru',
    after: 'final',
    needs: ['shuten', 'hannya'],
    line: 'Found glowing in a shed behind a bamboo grove. Nobody who worked on it will say where the engine came from.',
    rumour: 'Five gifts, each of them impossible. Everybody who ever asked for her has gone home.',
    trials: [
      trial('The stone bowl', '仏の石鉢', 'Win Zero Hour events', 6, s => count(ZERO, id => s.done[id]), 'wins'),
      trial('The jewelled branch', '蓬莱の枝', 'Win gold medals', 40, golds, 'golds'),
      trial('The robe that will not burn', '火鼠の衣', 'Lose the police at heat 5, once a night', 3, s => s.proto?.runs || 0, 'nights'),
      trial('The dragon’s jewel', '龍の珠', 'Reach', 380, s => s.stats.topKmh, 'km/h'),
      trial('The swallow’s shell', '燕の子安貝', 'Restore barn finds', 6, restored, 'cars'),
    ],
    price: 150000000,
    stats: stats(980, 940, 2.12, 'awd', 428, {
      drag: 0.33,
      aero: 1.9,
      brake: 1.95,
      steer: 1.14,
      slide: 0.3,
      turbo: 0,
      redline: 11000,
      nitro: 5,
      shift: 0.06,
      voice: 'vee',
    }),
    mods: [
      mod('Moon drive', '月輪', 15000000, 'A turbine in the ring of the tail lamp. It burns blue and it does not get hot.', {
        kw: 1.3,
        top: 14,
      }),
      mod('Robe of feathers', '羽衣', 13000000, 'Twelve feathers along the tail, each a wing of its own.', {
        grip: 0.12,
        aero: 0.5,
        brake: 0.06,
      }),
      mod('Bamboo light', '竹光', 12000000, 'The seams open and the light she was found in comes out.', { kw: 1.06, nitro: 3, top: 8 }),
      mod('Silk and wire', '絹糸', 14000000, 'Panels thin enough to read by, held with gold thread.', {
        kg: 0.93,
        grip: 0.04,
        brake: 0.05,
      }),
    ],
  },
];
const ZERO = ['zero1', 'zero2', 'zero3', 'zero4', 'zero5', 'zero6'];
export const MYTH = Object.fromEntries(MYTHS.map(m => [m.id, m]));
const BY_EVENT = Object.fromEntries(MYTHS.map(m => [m.event, m]));
export const isMyth = id => Object.hasOwn(MYTH, id);
export const mythOf = event => BY_EVENT[event] || null;

/** Gives each a row in the car table. Not enumerable: lists of the seven models stay lists of seven */
export function registerMyths(table) {
  for (const m of MYTHS)
    Object.defineProperty(table, m.id, { value: { name: m.name, jp: m.jp, cls: 'YY', price: m.price, speeds: 6, ...m.stats, myth: m.id } });
}

// ---------------------------------------------------------------- strength
/** The car as built, with the modifications among its parts. Ordinary parts do nothing here */
export function mythSpec(row, parts = {}) {
  const fx = MYTH[row.myth].mods.filter((_, i) => parts[MOD_IDS[i]]).map(m => m.fx),
    add = k => fx.reduce((a, f) => a + (f[k] || 0), 0),
    mul = k => fx.reduce((a, f) => a * (f[k] || 1), 1),
    top = (row.top + add('top')) / 3.6;
  return {
    power: row.kw * 1000 * mul('kw'),
    mass: row.kg * mul('kg'),
    grip: +(row.grip + add('grip')).toFixed(3),
    drive: row.drive,
    drag: row.drag,
    aero: row.aero + add('aero'),
    brake: +(row.brake + add('brake')).toFixed(3),
    steer: row.steer,
    slide: row.slide,
    turbo: row.turbo,
    nitro: row.nitro + add('nitro'),
    gears: [0.23, 0.37, 0.52, 0.68, 0.84, 1].map(r => +(r * top).toFixed(2)),
    shift: row.shift,
    redline: row.redline,
    voice: row.voice,
  };
}
/** Past the end of the old scale: 1000 to 1099 is YY 00 to 99, 1100 to 1199 is ZZ 00 to 99 */
export const YY = 1000,
  ZZ = 1100;
export const mythShown = raw => YY + Math.floor(Math.min(199, Math.max(1, (raw - 1400) / 2.2)));
/** What the badge says after the class: three digits up to X, two past it */
export const digits = pi => (pi >= YY ? String(pi % 100).padStart(2, '0') : String(pi));

// ---------------------------------------------------------------- the way to them
/** Whether the player has got far enough in the story to have heard of it */
export const heardOf = (m, s, chapter) => chapter >= m.chapter && (!m.after || !!s.done[m.after]);
/** {rows: [{name, jp, text, have, need, unit, done}], done, of, lack: other cars that must be owned first} */
export function progress(id, s) {
  const m = MYTH[id],
    rows = m.trials.map(t => {
      const have = Math.min(t.need, Math.floor(t.have(s) || 0));
      return { ...t, have, done: have >= t.need };
    }),
    lack = (m.needs || []).filter(x => !s.cars[x]);
  return { rows, done: rows.filter(r => r.done).length, of: rows.length, lack };
}
/** The keeper asks for the duel */
export function called(id, s, chapter) {
  const p = progress(id, s);
  return heardOf(MYTH[id], s, chapter) && p.done === p.of && !p.lack.length;
}
/** A keeper's car against yours, whatever you came in: a touch quicker than you in a straight line, a touch slower round a corner */
export function tuneKeeper(spec, me) {
  const k = spec.mass;
  spec.power = (me.power / me.mass) * k * 1.03;
  spec.grip = me.grip * 0.985;
  spec.brake = me.brake;
  spec.aero = me.aero;
  spec.drag = me.drag * (k / me.mass);
  const top = me.gears.at(-1) / spec.gears.at(-1);
  spec.gears = spec.gears.map(g => g * top);
}
