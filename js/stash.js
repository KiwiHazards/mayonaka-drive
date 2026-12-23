// Hidden parts that are not road legal. The bar's friends (story.js) say roughly where each one is once enough jobs are
// done; then it is found at the roadside, belongs to the whole garage and goes on any car. Data and rules only, no DOM and no three.js.
// The places are in stash-world.js, the screens in stash-ui.js, what the police make of it in police.js.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ROOM = 3, // as many as one car has room for
  JOBS = 6; // the highest level: the bar's jobs, all done

const part = (id, level, name, jp, o) => ({ id, level, name, jp, ...o });
/**
 * level: jobs done for the bar before the tip comes. loud: how much the police notice it, 0 to 2.
 * place: road, s metres along it, lat: metres right of the centre line (less than 0 = left), lift: see finds.js. kind: what it lies in.
 * off: the search circle's centre, metres from the true spot. tip: where it is. does, but: what it is good for, and what it costs you.
 * on: changes the car as driven, after the setup.
 */
export const HOT = [
  part('pipe', 1, 'Straight pipe', '直管', {
    loud: 2,
    place: { road: 'kuramae', s: 415, lat: -8.3 },
    kind: 'drums',
    off: [60, 40],
    tip: ['Michiyo knows a welder in Kuramae.', 'He leaves things behind the oil drums.'],
    does: 'Power up 5%.',
    but: 'The police hear it from far off.',
    on: p => (p.power *= 1.05),
  }),
  part('scanner', 1, 'Police scanner', '傍受無線', {
    loud: 0,
    place: { road: 'hakusan', s: 372, lat: -8.3 },
    kind: 'locker',
    off: [-50, 60],
    tip: ['A radio man on Hakusan-dori retired.', 'His last set is in a coin locker.'],
    does: 'Tells you when a patrol is near, and marks it on the map from further away.',
    but: 'Nothing, as long as it stays under the dash.',
  }),
  part('chip', 2, 'Unlocked chip', '裏チップ', {
    loud: 0,
    place: { road: 'shinjuku', s: 1430, lat: -9.6, lift: 0.65 },
    kind: 'locker',
    off: [70, -50],
    tip: ['Shota lost a bet on the expressway.', 'What he owes is in a locker in Shinjuku.'],
    does: 'Top speed up 4%, quicker shifts.',
    but: 'Longer gears, so it pulls away a touch slower.',
    on: p => {
      p.gears = p.gears.map(g => +(g * 1.04).toFixed(2));
      p.shift = +(p.shift * 0.8).toFixed(3);
    },
  }),
  part('slicks', 3, 'Bald slicks', '溝なしタイヤ', {
    loud: 1,
    place: { road: 'roppongi', s: 1390, lat: -8.3 },
    kind: 'drums',
    off: [-60, -50],
    tip: ['A race team left Roppongi in a hurry.', 'Their tyres are still under a sheet.'],
    does: 'Much more grip in the dry.',
    but: 'Less grip than before in the rain.',
    on: p => {
      p.grip += 0.09;
      p.slick = 0.16;
    },
  }),
  part('plate', 3, 'Turning plate', '回転ナンバー', {
    loud: 1,
    place: { road: 'sotobori', s: 612, lat: -8.3 },
    kind: 'crate',
    off: [50, 70],
    tip: ['Hatano has a car with three names.', 'The spare plate frame is near Sotobori.'],
    does: 'In a chase the police lose you in two thirds of the time.',
    but: 'An officer close by will spot it.',
  }),
  part('fuel', 4, 'Race methanol', '競技用燃料', {
    loud: 1,
    place: { road: 'bay', s: 1430, lat: -9.6, lift: 0.65 },
    kind: 'drums',
    off: [-70, 60],
    tip: ['A blue drum came in at the harbour.', 'It is on no list. Ask nobody.'],
    does: 'Power up 7%.',
    but: 'You can smell it at a traffic light. So can they.',
    on: p => (p.power *= 1.07),
  }),
  part('nitrous', 5, 'Unmarked bottle', '無印ボンベ', {
    loud: 1,
    place: { road: 'chuo', s: 612, lat: -8.3 },
    kind: 'crate',
    off: [60, -60],
    tip: ['Under the old signs on Chuo-dori', 'there is a crate marked soda water.'],
    does: 'Two and a half seconds more nitro, even with no kit fitted.',
    but: 'No label, so no excuse either.',
    on: p => (p.nitro += 2.5),
  }),
  part('box', 6, 'The grey box', '灰色の箱', {
    loud: 2,
    place: { road: 'pass', s: 1128, lat: 8.2 },
    kind: 'shrine',
    off: [40, -60],
    tip: ['Kei drove nine years with a grey box.', 'It waits on the pass, by the closed tea house.'],
    does: 'Power up 8%, and the boost comes in harder.',
    but: 'Every officer in the city knows that whistle.',
    on: p => {
      p.power *= 1.08;
      p.turbo = clamp(p.turbo + 0.15, 0, 1);
    },
  }),
];
export const PART = Object.fromEntries(HOT.map(h => [h.id, h]));
export const CIRCLE = 130; // radius of a search area, metres
const has = (o, k) => !!o && Object.hasOwn(o, k);

/** The saved field, made safe: {id: 0 heard of, 1 found}, or null for none. level: jobs done */
export function cleanStash(saved, level) {
  const out = {};
  for (const h of HOT) if (has(saved, h.id) && h.level <= level) out[h.id] = +(saved[h.id] === 1);
  return Object.keys(out).length ? out : null;
}
export const found = (s, id) => has(s.stash, id) && s.stash[id] === 1;
/** What is fitted to a car, made safe */
export const cleanMods = (list, s) =>
  Array.isArray(list)
    ? HOT.filter(h => list.includes(h.id) && found(s, h.id))
        .map(h => h.id)
        .slice(0, ROOM)
    : [];
/** Tips that have come due, now heard: a list, mostly empty */
export function hear(s, level) {
  const now = HOT.filter(h => h.level <= level && !has(s.stash, h.id));
  for (const h of now) (s.stash ||= {})[h.id] = 0;
  return now;
}
/** The player has stopped at the place */
export function take(s, id) {
  if (!has(s.stash, id) || s.stash[id] !== 0) return false;
  s.stash[id] = 1;
  return true;
}
/** A finished spec with these parts on it. The spec is a fresh one, so it is changed in place */
export function withMods(spec, mods) {
  for (const id of mods || []) PART[id]?.on?.(spec);
  return spec;
}
/** How much the police notice, all together */
export const loud = mods => (mods || []).reduce((a, id) => a + (PART[id]?.loud || 0), 0);
/** The search areas not yet followed up, in plan metres, as in finds.js. quiet: not pointed to from the edge of the minimap */
export const areas = (s, plan) =>
  HOT.filter(h => has(s.stash, h.id) && !found(s, h.id)).map(h => {
    const p = plan(h.place.road, h.place.s, h.place.lat);
    return { f: h, x: p.x + h.off[0], y: p.y + h.off[1], r: CIRCLE, rgb: '255,90,80', quiet: true };
  });
