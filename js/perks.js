// What skills, crew, car mastery, your own garage and the rest may change, and how far. One table, so that nothing adds up to too much.
// Pure data, imports nothing. Who gives what: `perks(state)` of each part in js/rise.js. Who asks: `camp.perk(id)` on the road (0 in every
// event, battle and borrowed car, so medals, ghosts and rivals stay fair) and `career.perk(id)` in the garage and shops.
// Each value is added up over all parts and then kept between min and max. 0 means: as if there were none of this. count: a number, no share.
export const EFFECTS = {
  // damage
  hurt: { min: -0.5, max: 0, text: n => `Blows to your car do ${pc(-n)} less` },
  ram: { min: 0, max: 0.6, text: n => `Your blows do ${pc(n)} more to police cars` },
  mend: { min: 0, max: 0.25, text: n => `A takedown repairs ${pc(n)} of your car` },
  limp: { min: 0, max: 1, text: () => 'Once a drive, a wreck limps on' },
  // drift and chains
  chain: { min: 0, max: 0.8, text: n => `Skill chains wait ${pc(n)} longer` },
  forgive: {
    min: 0,
    max: 4,
    count: true,
    text: n => `${n > 1 ? `${n} knocks` : 'One knock'} in each chain ${n > 1 ? 'are' : 'is'} forgiven`,
  },
  points: { min: 0, max: 0.4, text: n => `Skill chains are worth ${pc(n)} more` },
  slidenos: { min: 0, max: 1, text: n => `Slides fill ${pc(n)} more nitro` },
  exit: { min: 0, max: 0.3, text: n => `A push of ${pc(n)} out of a long slide` },
  // clean driving and challenges (js/clean.js)
  brush: { min: 0, max: 0.8, text: n => `Knocks can be ${pc(n)} harder before they count` },
  slip: { min: -0.7, max: 0, text: n => `A knock takes ${pc(-n)} less off a clean drive` },
  spare: { min: 0, max: 1, text: () => 'One knock is allowed when an event must be clean' }, // for tasks about events only: no medal asks it
  dare: { min: 0, max: 0.5, text: n => `Dares give you ${pc(n)} more time` },
  // police
  sight: { min: -0.35, max: 0, text: n => `The police see ${pc(-n)} less far` },
  hide: { min: -0.4, max: 0, text: n => `They give up looking ${pc(-n)} sooner` },
  tool: { min: -0.35, max: 0, text: n => `Your tools are ready ${pc(-n)} sooner` },
  bounty: { min: 0, max: 0.5, text: n => `Bounty is worth ${pc(n)} more` },
  // racing in traffic
  draft: { min: 0, max: 0.4, text: n => `A slipstream pulls ${pc(n)} harder` },
  nearnos: { min: 0, max: 1, text: n => `Near misses fill ${pc(n)} more nitro` },
  nitro: { min: 0, max: 0.3, text: n => `The nitro tank holds ${pc(n)} more` },
  // garage and money
  repair: { min: -0.5, max: 0, text: n => `The mechanic costs ${pc(-n)} less` },
  bay: { min: 0, max: 0.5, text: n => `Repair bays mend ${pc(n)} more` },
  resale: { min: 0, max: 0.15, text: n => `The dealer pays ${pc(n)} more for your cars` }, // never enough to buy, sell and gain
  rumour: { min: 0, max: 0.5, text: n => `Rumours come ${pc(n)} sooner` },
  cash: { min: 0, max: 0.25, text: n => `${pc(n)} more money on the open road` },
  fans: { min: 0, max: 0.25, text: n => `${pc(n)} more fans on the open road` },
  xp: { min: 0, max: 0.5, text: n => `${pc(n)} more driver points` },
};
const pc = n => Math.round(Math.abs(n) * 100) + '%';
/** The line for one effect: 'Blows to your car do 10% less' */
export const say = (id, n) => EFFECTS[id].text(n);
/** Adds up lists of {effect: value} into one, kept within the limits. Unknown names are left out */
export function sum(lists) {
  const out = {};
  for (const l of lists) for (const id in l || {}) if (EFFECTS[id] && Number.isFinite(+l[id])) out[id] = (out[id] || 0) + +l[id];
  for (const id in out) out[id] = Math.max(EFFECTS[id].min, Math.min(EFFECTS[id].max, out[id]));
  return out;
}
