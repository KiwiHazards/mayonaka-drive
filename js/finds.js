// Barn finds: forgotten cars, the rumours that lead to them and the work of restoring them. Data and rules only, no
// DOM and no three.js, so career.js can use it and Node can test it. The places and the reveal are in finds-world.js.
//
// A found car is its own car ('find-momo'), kept beside the model it is built on: its own parts, setup and look, so
// nothing the player owns can be overwritten. Anything that needs the model asks modelOf(id).

/** How far a find has come. Stored in career.state.finds.at[id]; no entry means the rumour is not heard yet. */
export const HEARD = 0,
  FOUND = 1, // at Night Owl Tuning, nothing done; FOUND + n: n steps done
  DONE = 5;

/** Restoring, in order. share: part of the model's price. Together they are 55 percent of it. */
export const STEPS = [
  { name: 'Clean', jp: '洗車', share: 0.08, did: 'Washed. The rust is showing now.' },
  { name: 'Body', jp: '板金', share: 0.17, did: 'Rust cut out, panels in primer.' },
  { name: 'Engine', jp: 'エンジン', share: 0.2, did: 'It runs. The lamps work.' },
  { name: 'Paint', jp: '塗装', share: 0.1, did: 'Painted. It is finished.' },
];

const find = (id, o) => ({ id, model: id, car: 'find-' + id, ...o });
/**
 * place: road, s metres along it, front: metres left of the centre line to the door, lift: its floor above the road
 * (on the elevated roads, so the parapet does not hide it). kind and sign: what stands there.
 * paint, rim, glow: its own colours. parts: already fitted. off: the search circle's centre, metres from the true spot.
 * lines: the rumour. line: its history.
 */
export const FINDS = [
  find('momo', {
    name: 'Hoshi Momo Morning Set',
    jp: '星モモ 朝定食',
    place: { road: 'roppongi', s: 759, front: 8.6 },
    kind: 'shed',
    sign: 'cat',
    board: 'みどり倉庫',
    paint: { name: 'Melon soda', hex: '#62c79a' },
    rim: { name: 'Cream steel wheels', hex: '#f4e2b8' },
    glow: '#ffb46a',
    parts: { turbo: 1 },
    off: [-90, 70],
    title: '喫茶の車',
    lines: ['A cafe in Roppongi stopped delivering.', 'Its little car never left the shed.'],
    line: 'It carried thick toast round Roppongi until the owner hung up her apron.',
  }),
  find('tsubame', {
    name: 'Hayama Tsubame Blue Hour',
    jp: '葉山ツバメ 青の時間',
    place: { road: 'hibiya', s: 1290, front: 8.6 },
    kind: 'garage',
    sign: 'shutter',
    board: '青木調律所',
    paint: { name: 'Blue hour', hex: '#2a3f86' },
    rim: { name: 'Silver piano wheels', hex: '#cfd8ff' },
    glow: '#7fa8ff',
    parts: { tyres: 1, brakes: 1 },
    off: [110, 80],
    title: '調律師の車庫',
    lines: ['North of the book street, a shutter', 'has not opened since the piano stopped.'],
    line: 'A piano tuner drove it home after last sets. He moved south in 1981.',
  }),
  find('royale', {
    name: 'Ginza Royale Kohaku',
    jp: '銀座ロイヤル 琥珀',
    place: { road: 'harumi', s: 624, front: 8.6 },
    kind: 'arch',
    sign: 'lamp',
    board: '高架下 三号',
    paint: { name: 'Old amber', hex: '#9a5216' },
    rim: { name: 'Gold wire wheels', hex: '#ffcc66' },
    glow: '#ff9a3c',
    parts: { engine: 1, suspension: 1 },
    off: [-100, -90],
    title: '金曜の琥珀',
    lines: ['Every Friday an amber saloon waited', 'by the Ginza arches. Then it did not.'],
    line: 'It waited outside the same jazz bar every Friday for nine years.',
  }),
  find('kagero', {
    name: 'Kitano Kagero Shiosai',
    jp: '北野カゲロウ 潮騒',
    place: { road: 'bay', s: 530, front: 9.8, lift: 0.65 },
    kind: 'boat',
    sign: 'sheet',
    board: '潮風艇庫',
    paint: { name: 'Sea glass', hex: '#1b9aa6' },
    rim: { name: 'White sail wheels', hex: '#ffffff' },
    glow: '#3fe0ff',
    parts: { turbo: 1, weight: 1 },
    off: [80, -110],
    title: '潮風の小屋',
    lines: ['Down by the bay, under a flapping sheet,', 'something still smells of sunscreen.'],
    line: 'Salt in the seats, a board rack, and one love song left in the tape deck.',
  }),
  find('suisei', {
    name: 'Musashi Suisei Kitakaze',
    jp: '武蔵スイセイ 北風',
    place: { road: 'shinjuku', s: 1130, front: 9.8, lift: 0.65 },
    kind: 'bay',
    sign: 'cat',
    board: '首都高 資材庫',
    paint: { name: 'North wind white', hex: '#c4dcf0' },
    rim: { name: 'Red works wheels', hex: '#ff4a3a' },
    glow: '#ff5a6e',
    parts: { gearbox: 1, tyres: 1 },
    off: [120, -60],
    title: '首都高の倉庫',
    lines: ['A road crew in Shinjuku keeps one bay', 'locked. Ask the cat.'],
    line: 'It ran the expressway before anyone thought to time it.',
  }),
  find('raiden', {
    name: 'Kitano Raiden Yoake',
    jp: '北野ライデン 夜明け',
    place: { road: 'yasukuni', s: 1278, front: 8.6 },
    kind: 'garage',
    sign: 'lamp',
    board: '有限会社 暁商会',
    paint: { name: 'First light', hex: '#c2386a' },
    rim: { name: 'Black gold wheels', hex: '#8a6a2a' },
    glow: '#ff6ad0',
    parts: { engine: 1, aero: 1 },
    off: [-70, 110],
    title: '夜明けの一台',
    lines: ['Past the last lights of Akihabara', 'a car waits for a race that never ran.'],
    line: 'Built for a dawn race that was called off. Fuelled, and never started.',
  }),
];
export const FIND = Object.fromEntries(FINDS.map(f => [f.id, f]));
const BY_CAR = Object.fromEntries(FINDS.map(f => [f.car, f]));
export const CIRCLE = 200; // radius of a search area, metres
/** Doors on Roppongi's pavement, metres along it: walkers there step round. Empty outside the campaign. */
export const doors = [];
/** Lucky cats on that pavement, [metres along it, side]: walkers pass on the far side of them. Empty outside the campaign */
export const perches = [];
/** Hiding places on it that are open, [metres along it, side] (js/hideouts-world.js): walkers go indoors there. Empty outside the campaign */
export const lanes = [];
/** Petrol stations on it, the same (js/fuel-world.js) */
export const courts = [];
/** While a car waits there (or its scene plays) walkers stay off the stretch from `from` to `to` metres past its door `at`:
 * the scene's whole picture, which looks back down the road. `cut` counts the moments when nothing is seen, so anyone
 * still inside may be moved at once. */
export const hush = { at: null, cut: 0, from: -20, to: 11 };

/** The find a car id stands for, or null for the seven models */
export const findOf = car => (Object.hasOwn(BY_CAR, car) ? BY_CAR[car] : null);
/** The one way to ask which model a car is */
export const modelOf = car => findOf(car)?.model || car;

/** Gives every found car a row in the car table. Not enumerable: lists of the seven models stay lists of seven. */
export function registerFinds(stats) {
  for (const f of FINDS)
    Object.defineProperty(stats, f.car, { value: { ...stats[f.model], name: f.name, jp: f.jp, model: f.model, find: f.id } });
}

const whole = (v, max) => (Number.isFinite(+v) ? Math.min(max, Math.max(0, Math.floor(+v))) : 0);
const known = v => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(+v);
/** A find as it is delivered to the garage */
const car = f => ({ parts: { ...f.parts }, look: { paint: 0, wheels: 0, wing: 0, glow: 0 }, owned: [] });

/**
 * The saved field, made safe. s: the career state, its cars already loaded. Never costs a car or money:
 * a found car in the garage means its find is finished, and a finished find always has its car.
 * (A task that takes cars away from the player must remove the find's entry as well, or it comes back.)
 */
export function cleanFinds(saved, s) {
  const d = saved && typeof saved === 'object' ? saved : {},
    was = d.at && typeof d.at === 'object' ? d.at : {},
    at = {};
  for (const f of FINDS) {
    if (Object.hasOwn(s.cars, f.car)) at[f.id] = DONE;
    else if (Object.hasOwn(was, f.id)) at[f.id] = known(was[f.id]) ? whole(was[f.id], DONE) : HEARD;
    if (at[f.id] === DONE && !s.sold?.[f.car]) s.cars[f.car] ||= car(f); // unless it has been sold (js/sell.js)
  }
  s.current ||= Object.keys(s.cars)[0] || null;
  return { at, visits: whole(d.visits, 999), km: whole(d.km, 1e9) };
}

/** Finds in the order their rumours were heard */
export const heard = s => FINDS.filter(f => Object.hasOwn(s.finds.at, f.id));
export const stepCost = (price, k) => Math.round((price * STEPS[k].share) / 1000) * 1000;
/** Steps done, 0 to 4, or -1 while the car is not yet at the garage */
export const stepsDone = (s, id) => (s.finds.at[id] >= FOUND ? s.finds.at[id] - FOUND : -1);

/**
 * The rumour that has become due, or null. They come one at a time, in order, at least MIN_GAP km (about half an hour of play) apart.
 * won: events cleared; bosses: bosses beaten.
 */
export const MIN_GAP = 32;
/** sooner: how much earlier they come, 0 to 0.5 (js/perks.js `rumour`) */
export function due(s, won, bosses, sooner = 0) {
  const n = heard(s).length,
    f = FINDS.find(x => !Object.hasOwn(s.finds.at, x.id)),
    km = s.stats.km;
  if (!f) return null;
  const earned = n
    ? bosses >= n || km >= 100 * n * (1 - sooner) || (s.finds.visits > 0 && won >= 3 + 4 * n)
    : won >= 3 || km >= 25 * (1 - sooner) || (won >= 1 && s.finds.visits > 0);
  if (!earned) return null;
  // the distance since the last one; a fresh campaign or a clock that has gone backwards does not wait
  if (n && km >= s.finds.km && km - s.finds.km < MIN_GAP * (1 - sooner)) return null;
  return f;
}
export function hear(s, won, bosses, sooner = 0) {
  const f = due(s, won, bosses, sooner);
  if (!f) return null;
  s.finds.at[f.id] = HEARD;
  s.finds.km = Math.floor(s.stats.km);
  return f;
}
/** The player has stopped at the place */
export function discover(s, id) {
  if (s.finds.at[id] !== HEARD) return false;
  s.finds.at[id] = FOUND;
  return true;
}
/** One step, all at once or not at all: check the money, pay, move on; the last one delivers the car. price: the model's */
export function restore(s, id, price) {
  const f = Object.hasOwn(FIND, id) ? FIND[id] : null,
    n = f ? s.finds.at[id] : null;
  if (!f || !(n >= FOUND && n < DONE)) return { ok: false, why: 'Nothing to restore' };
  const cost = stepCost(price, n - FOUND);
  if (!(s.cash >= cost)) return { ok: false, why: 'Not enough money' };
  s.cash -= cost;
  s.finds.at[id] = n + 1;
  if (n + 1 === DONE) s.cars[f.car] ||= car(f);
  return { ok: true, cost, step: n - FOUND };
}

/**
 * Whether the game is in a state for something of the barn finds to start. Police will be added here.
 * {mode, ev: an event, menu: a menu or shop is open, photo, fade, lesson: a lesson card is up}
 */
export const canStart = c => c.mode === 'roam' && !c.ev && !c.menu && !c.photo && !c.fade && !c.lesson;

/**
 * The search areas of rumours not yet followed up, in plan metres: {f, x, y, r}. plan: from net.js.
 * The centre is well off the true spot, which stays inside the circle.
 */
export const areas = (s, plan) =>
  FINDS.filter(f => s.finds.at[f.id] === HEARD).map(f => {
    const p = plan(f.place.road, f.place.s, -f.place.front);
    return { f, x: p.x + f.off[0], y: p.y + f.off[1], r: CIRCLE };
  });
