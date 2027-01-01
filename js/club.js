// House mode: what it takes to get in, and its switches in the save. Pure (Node too). How it looks: js/club-look.js, in the game:
// js/club-ui.js, its songs: js/clubtunes.js. Called "club" in the code, because "house" is the house rules there.

export const NEED = 10; // medals, each in another event
/** What nitro does to your eyes: full, soft (slow colours, nothing bends or folds), or nothing */
export const TRIPS = ['full', 'soft', 'off'];

export const medals = state => Object.values(state?.done || {}).filter(d => d?.medal).length;
export const isOpen = state => medals(state) >= NEED;

/** The switches as stored: only what differs from the standard (off, vivid colours). trip: only once it has been chosen */
export function cleanClub(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = {};
  if (d.on === 1) out.on = 1;
  if (d.plain === 1) out.plain = 1;
  if (TRIPS.includes(d.trip)) out.trip = d.trip;
  if (d.told === 1) out.told = 1;
  return Object.keys(out).length ? out : null;
}

/** As it holds now. calm: the player's device asks for less motion */
export const clubOf = (state, calm = false) => {
  const c = state?.club || {},
    on = !!c.on && isOpen(state);
  return { open: isOpen(state), on, vivid: on && !c.plain, trip: c.trip || (calm ? 'soft' : 'full') };
};

/** Change one switch: 'on', 'plain' or 'told' (true or false), or 'trip' (one of TRIPS). False when it is not to be had yet */
export function setClub(state, key, value) {
  if (!isOpen(state)) return false;
  const next = { ...state.club };
  if (key === 'trip') next.trip = value;
  else if (value) next[key] = 1;
  else delete next[key];
  const c = cleanClub(next);
  if (c) state.club = c;
  else delete state.club;
  return true;
}
