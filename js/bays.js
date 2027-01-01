// Repair bays: twelve marked stretches of kerb lane. Drive through one slowly and the part that is worst is put right, in a police chase
// too. Each works once in a chase. Where they are and the rules, pure (Node: tools/bays.mjs). In the game: js/bays-world.js.
import { ROAD, plan } from './net.js';
import { worst, fix, ease } from './harm.js';

export const HALF = 13, // metres before and behind its middle
  LANE = 5.4, // the kerb lane
  WIDE = 2.1, // how far from the lane's middle still counts
  SLOW = 11, // m/s: faster than this nobody can work on it
  TIME = 1.5, // seconds they need
  NEAR = 420; // metres from which the Heat box tells of one
// side: -1 the lane of those who drive up the road, 1 of those who come back
export const BAYS = [
  { id: 'r1', road: 'roppongi', s: 905, side: -1 },
  { id: 'r2', road: 'roppongi', s: 1880, side: 1 },
  { id: 's1', road: 'shinjuku', s: 340, side: -1 },
  { id: 's2', road: 'shinjuku', s: 1167, side: 1 },
  { id: 's3', road: 'shinjuku', s: 1840, side: -1 },
  { id: 'b1', road: 'bay', s: 940, side: -1 },
  { id: 'b2', road: 'bay', s: 1240, side: 1 },
  { id: 'b3', road: 'bay', s: 1617, side: -1 },
  { id: 'h1', road: 'hibiya', s: 390, side: -1 },
  { id: 'h2', road: 'hibiya', s: 505, side: 1 },
  { id: 'y1', road: 'yasukuni', s: 1205, side: -1 },
  { id: 'k1', road: 'hakusan', s: 690, side: 1 },
];
export const inside = (b, road, s, lat) => b.road === road && Math.abs(s - b.s) < HALF && Math.abs(lat - b.side * LANE) < WIDE;

/** The crew's rules. step() is called with where the car is; it returns the part that has just been put right, or null */
export function createCrew() {
  const used = new Set();
  return {
    used,
    bay: null, // the one you are in
    t: 0, // how long they have worked
    /** more: how much of the next part they do as well (js/perks.js `bay`) */
    step(dt, { road, s, lat, speed, chase, more }, harm) {
      const b = BAYS.find(x => inside(x, road, s, lat)) || null;
      if (b !== this.bay) ((this.bay = b), (this.t = 0));
      // without the police about, a bay is ready again as soon as you are gone
      if (!chase && used.size && !BAYS.some(x => used.has(x.id) && x.road === road && Math.abs(x.s - s) < 80)) used.clear();
      if (!b || used.has(b.id)) return null;
      const part = worst(harm);
      const crew = harm.kin?.crew; // a quicker one: js/kintsugi.js
      if (!part || speed > (crew?.slow ?? SLOW)) return null;
      if ((this.t += dt) < (crew?.time ?? TIME)) return null;
      used.add(b.id);
      this.t = 0;
      fix(harm, part);
      const next = more ? worst(harm) : null;
      if (next) ease(harm, next, more);
      return part;
    },
    /** The next bay ahead on this road that still works, on the driver's own side: { b, d: metres } or null */
    ahead(road, s, face) {
      let out = null;
      for (const b of BAYS) {
        const d = (b.s - s) * face;
        if (b.road === road && b.side === -face && !used.has(b.id) && d > -HALF && d < NEAR && !(out && out.d <= d)) out = { b, d };
      }
      return out;
    },
    reset() {
      used.clear();
      this.bay = null;
      this.t = 0;
    },
  };
}
/** Places for the full map: [{x, y}] */
let spots = null;
export const onMap = () => (spots ||= BAYS.filter(b => ROAD[b.road]).map(b => plan(b.road, b.s)));
/** The bay the minimap points at just now, set by js/bays-world.js: {x, y} on the plan, or null */
export const guide = { at: null };
