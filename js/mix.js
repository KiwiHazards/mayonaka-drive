// Who else is on the road at night: the campaign's own traffic models (js/haulers.js), where they drive and how often.
// The pool of js/main.js keeps its thirteen cars and their order. In free roam a car that is about to appear may put on one of the new
// bodies instead (a guise), and takes it off again when it leaves. In an event nobody does and no chance number is drawn for it,
// so events run exactly as they always have. The rules at the top are plain data (tools/mix.mjs).
import { hull } from './crash.js';
import { ROAD, DOWN, exits } from './net.js';
import { isFar } from './places.js';
import { aside } from './seasons.js';

/** heavy: kerb lane, never downtown nor on the mountain. town: downtown's streets only. bodies: how many stand ready, each in the next paint */
export const RULES = {
  'Night bus': { heavy: true, bodies: 1 },
  'Flatbed lorry': { heavy: true, bodies: 2 },
  Dekotora: { heavy: true, bodies: 2 },
  'Flower van': { bodies: 2 },
  Scooter: { town: true, bodies: 3 },
};
export const NAMES = Object.keys(RULES);
/** The share of the cars that appear on a road. Whoever is missing does not drive there; nobody new on the mountain */
export const SHARE = {
  ring: { 'Night bus': 0.09, 'Flatbed lorry': 0.12, Dekotora: 0.06, 'Flower van': 0.13 },
  bay: { 'Night bus': 0.07, 'Flatbed lorry': 0.16, Dekotora: 0.12, 'Flower van': 0.08 },
  far: { 'Night bus': 0.12, 'Flatbed lorry': 0.18, Dekotora: 0.12, 'Flower van': 0.05 },
  wangan: { 'Night bus': 0.07, 'Flatbed lorry': 0.2, Dekotora: 0.24, 'Flower van': 0.03 }, // where a dekotora belongs
  tama: { 'Flatbed lorry': 0.14, 'Flower van': 0.06 }, // a narrow road with tunnels: cedar from the timber yard, no coach and no dekotora
  kurokami: { 'Flatbed lorry': 0.1, 'Flower van': 0.08 }, // hairpins: nothing longer than the cedar lorry
  shonan: { 'Flower van': 0.12 }, // the coast road before sunrise: nobody long, flowers for the market
  asakusa: { 'Flower van': 0.16, Scooter: 0.24 }, // lanes too narrow for anything long
  shibuya: { 'Night bus': 0.1, 'Flower van': 0.13, Scooter: 0.26 }, // as downtown, and the last buses home
  city: { 'Flower van': 0.14, Scooter: 0.3 },
};
/** Which of those a road goes by, or null */
export const placeOf = id => {
  const R = ROAD[id];
  if (!R || id === 'pass') return null;
  if (R.di === DOWN || id === 'garage') return 'city'; // from the parking garage one sees the street outside
  return SHARE[id] ? id : isFar(R.di) ? 'far' : R.di < DOWN ? 'ring' : null;
};
/** Who it is, from a chance number 0 to 1: a name, or null for one of the old thirteen */
export function choose(place, x) {
  for (const [name, k] of Object.entries(SHARE[place] || {})) if ((x -= k) < 0) return name;
  return null;
}
/** May this model be on that road at all? */
export const allowed = (name, id) => {
  const r = RULES[name],
    di = ROAD[id].di;
  return !r || (r.heavy ? di !== DOWN && id !== 'pass' : !r.town || di === DOWN || id === 'garage' || !!SHARE[id]?.[name]);
};
const LATE = 700; // metres before a tunnel that forks: a lorry just ahead of you there could not follow you into the city

export class Mix {
  constructor(E, camp) {
    this.E = E;
    this.camp = camp;
    this.bodies = []; // {ty, o, t: who wears it}
    this.slots = new Set();
  }
  /** Build them, once, when the campaign opens. Chance stays where it was */
  ready() {
    if (this.bodies.length) return;
    const { E } = this;
    aside(() => {
      for (const ty of E.haulers())
        for (let i = 0; i < RULES[ty.name].bodies; i++) {
          const o = ty.make();
          E.setLayer(o.group, 1);
          o.group.visible = false;
          E.scene.add(o.group);
          this.bodies.push({ ty, o, t: null });
        }
    });
    for (const t of [...E.traffic, ...this.camp.ramps.cars.map(c => c.t)])
      if (t.ty.kmh && !t.siren) {
        this.slots.add(t);
        t.base = { ty: t.ty, o: t.o };
      }
  }
  get open() {
    const c = this.camp;
    return c.mode === 'roam' && !c.ev && !c.battle.on && !c.school.on;
  }
  /** Body number i on a car of the pool (from 1, the order of `bodies`), or 0: its own */
  put(t, i) {
    if ((t.guise || 0) === i || !this.slots.has(t)) return;
    t.o.group.visible = false;
    if (t.guise) this.bodies[t.guise - 1].t = null;
    const B = i ? this.bodies[i - 1] : t.base;
    if (i) {
      if (B.t) this.put(B.t, 0); // only on the way back through a rewind
      B.t = t;
    }
    t.guise = i;
    t.ty = B.ty;
    t.o = B.o;
    t.len = B.ty.length;
    Object.assign(t, hull(t));
    t.o.group.visible = t.on;
  }
  /** Its own body again. Not while you sit in it: hand() of js/jumpin-ui.js lets go first */
  bare(t) {
    if (t.guise && !t.taken) this.put(t, 0);
  }
  /** Before a car appears on road `id`: who is it? One chance number in free roam, none otherwise */
  wear(t, id) {
    if (!this.open || !this.slots.has(t)) return;
    const name = this.force || choose(placeOf(id), Math.random()); // force: tests
    if (name && allowed(name, id)) this.dress(t, name);
  }
  dress(t, name) {
    const i = this.bodies.findIndex(b => b.ty.name === name && !b.t);
    if (i >= 0) this.put(t, i + 1);
    return i >= 0;
  }
  heavy(t) {
    return !!RULES[t.ty.name]?.heavy;
  }
  /** The lane it takes instead of `lane` on the ring */
  lane(t, lane) {
    return this.heavy(t) ? Math.sign(lane) * 5.4 : lane;
  }
  /** Not a place for it to appear: a tunnel that forks is close ahead, and you are behind it */
  wrong(t, id, s, dir, face) {
    if (!this.heavy(t) || dir !== face) return false;
    const to = exits(id, dir)[1];
    return !!to && !allowed(t.ty.name, to) && (dir > 0 ? (this.camp.paths[ROAD[id].di]?.len ?? ROAD[id].len) - s : s) < LATE;
  }
  /** Through a tunnel with you, on road `to` now. False: it took the other way */
  follow(t, to) {
    if (!t.guise) return true;
    if (!allowed(t.ty.name, to)) return false;
    if (this.heavy(t) && ROAD[to].di < DOWN) t.lane = Math.sign(t.lane || t.lat) * 5.4;
    return true;
  }
  /** Everybody as they were: before an event, a still, the ending, casual mode */
  plain() {
    for (const t of this.slots)
      if (t.guise && !t.taken) {
        if (t.on) this.camp.drop(t);
        this.bare(t);
      }
  }
}
