// House mode: what it takes to get in, and its switches in the save. Pure (Node too). How it looks: js/club-look.js, in the game:
// js/club-ui.js, its songs: js/clubtunes.js. Called "club" in the code, because "house" is the house rules there.

import { SHOWS, TINTS, cleanNights, hasShow, hasTint } from './clubnights.js';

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
  if (d.tint !== 'vivid' && d.tint !== 'plain' && TINTS.some(t => t.id === d.tint)) out.tint = d.tint;
  if (d.show !== 'mirror' && SHOWS.some(t => t.id === d.show)) out.show = d.show;
  const nights = cleanNights(d.nights); // the house campaign, js/clubnights.js
  if (nights) out.nights = nights;
  return Object.keys(out).length ? out : null;
}

/** As it holds now. calm: the player's device asks for less motion */
export const clubOf = (state, calm = false) => {
  const c = state?.club || {},
    on = !!c.on && isOpen(state);
  const tint = c.plain ? 'plain' : c.tint && hasTint(state, c.tint) ? c.tint : 'vivid';
  return {
    open: isOpen(state),
    on,
    vivid: on && tint === 'vivid',
    trip: c.trip || (calm ? 'soft' : 'full'),
    tint,
    show: c.show && hasShow(state, c.show) ? c.show : 'mirror',
  };
};

/** Change one switch: 'on', 'plain' or 'told' (true or false), 'trip' (one of TRIPS), 'tint' or 'show' (an id of js/clubnights.js that is won). False when it is not to be had yet */
export function setClub(state, key, value) {
  if (!isOpen(state)) return false;
  const next = { ...state.club };
  if (key === 'trip') next.trip = value;
  else if (key === 'tint') {
    if (!hasTint(state, value)) return false;
    delete next.plain;
    delete next.tint;
    if (value === 'plain') next.plain = 1;
    else if (value !== 'vivid') next.tint = value;
  } else if (key === 'show') {
    if (!hasShow(state, value)) return false;
    next.show = value;
  } else if (value) next[key] = 1;
  else delete next[key];
  const c = cleanClub(next);
  if (c) state.club = c;
  else delete state.club;
  return true;
}

/** The next colour (kind 'tint') or light show ('show') among those that are won */
export function nextOf(state, kind, d = 1) {
  const list = (kind === 'tint' ? TINTS : SHOWS).filter(t => (kind === 'tint' ? hasTint : hasShow)(state, t.id)),
    i = list.findIndex(t => t.id === clubOf(state)[kind]);
  return list[(i + d + list.length) % list.length];
}
