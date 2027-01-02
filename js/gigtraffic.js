// Who is on the road while a night of the house campaign is played (js/gig.js): fewer cars than in free roam, and in patterns that suit
// what the floor likes: a pair to go between, a slalom to weave, somebody quick to sit behind, a line in time with the record. The same
// patterns the skill floor teaches (js/warehouse.js). The rules are plain data and maths (Node: tools/gigtraffic.mjs). `crowd` puts a
// wave on the road for the ring (js/campaign.js) and the wide roads of the big map (js/fartraffic.js). Streets and narrow roads have no
// room for patterns: there `share` alone makes it quieter. Called from the traffic step, so its chance is on Rewind's tape.
import { hull } from './crash.js';
import { DOWN } from './net.js';

const { abs, min, max, round, floor } = Math,
  clamp = (x, a, b) => min(b, max(a, x)),
  KERB = -4.9, // as on the skill floor: a little closer together than the lanes, so that a pass counts as a near one
  INNER = -1.9,
  MID = -3.8, // the middle of a pair
  SPARE = 0.75; // metres either side of you between the two of a pair: both are near misses, with room to be 40 cm off

/**
 * By what the floor likes (js/clubnights.js LIKES). share: of the pool, about the most there are at once (free roam has 0.8).
 * street: the same where there is no room for patterns; a floor that wants passes needs somebody to pass. waves: the patterns
 * in turn. rest: metres of empty road between two. meet: metres between two cars coming the other way. inner: how many of those
 * drive by the centre line, where a head-on near miss is to be had.
 */
export const PLANS = {
  mix: { share: 0.5, street: 0.65, waves: ['weave', 'pair', 'tow', 'one'], rest: 130, meet: 220, inner: 0.5 },
  close: { share: 0.5, street: 0.65, waves: ['pair', 'weave', 'pair', 'line'], rest: 110, meet: 200, inner: 0.6 },
  slide: { share: 0.25, street: 0.25, waves: ['one'], rest: 260, meet: 380, inner: 0 },
  fast: { share: 0.35, street: 0.35, waves: ['tow'], rest: 120, meet: 340, inner: 0 },
  clean: { share: 0.35, street: 0.35, waves: ['file'], rest: 180, meet: 300, inner: 0 },
  beat: { share: 0.5, street: 0.65, waves: ['line', 'line', 'pair'], rest: 120, meet: 260, inner: 0.3 },
};
export const START = 190, // metres ahead of you at which a wave begins
  LATER = 290, // in flow state, as the other traffic
  END = 425; // none of it further off: the ring takes cars off the road at 430

/** Metres between two cars of a line, so that one is passed every second, fourth or eighth beat. dv: how much faster you are, m/s */
export function step(dv, beat) {
  const one = max(12, dv) * (beat > 0.2 && beat < 2 ? beat : 0.5);
  for (const n of [2, 4, 8]) if (one * n >= 42) return min(one * n, 90);
  return 60;
}
/**
 * A pattern: [[metres after its first car, metres right of the centre seen your way]...] and its speed. v: yours, m/s; pace: what slow
 * traffic does here; flip: the other way round; width: yours; wide: of a car of it; beat: seconds from one to the next.
 */
export function wave(kind, { v, pace, flip, width = 1.75, wide = 1.7, beat = 0.5 }) {
  const dv = v - pace;
  if (kind === 'pair') {
    const off = SPARE + width / 2 + wide / 2;
    return { own: pace, cars: [[0, MID - off], [0, MID + off]] }; // prettier-ignore
  }
  if (kind === 'weave') {
    const gap = clamp(dv * 1.6, 30, 60); // under the 2.6 s a weave may take from one to the next
    return { own: pace, cars: [0, 1, 2].map(i => [i * gap, !(i % 2) === !flip ? KERB : INNER]) };
  }
  if (kind === 'line') return { own: pace, cars: [0, 1, 2, 3].map(i => [i * step(dv, beat), KERB]) };
  if (kind === 'file') return { own: pace, cars: [0, 1].map(i => [i * 110, -5.4]) };
  // quick enough for a slipstream (22 m/s), slow enough to be caught
  if (kind === 'tow') return { own: clamp(v * 0.7, 25, 44), cars: [[0, flip ? -5.4 : -2.1]] };
  return { own: pace, cars: [[0, flip ? INNER : KERB]] };
}

/** The most cars while a night is on, as a share of the pool, or null when none is. Roads with no patterns take this as it is */
export const share = camp => (camp.gig?.on && camp.mode === 'roam' ? PLANS[camp.gig.now.rule].street : null);
/** Does this wide road have room for patterns at s, and for a while on? far: a road of js/farroad.js. Two lanes each way at the least */
export const roomy = (far, s) => [-60, 0, 200].every(d => far.lanes(s + d) >= 2) && !far.narrow;

/** Out of its pattern, where the road has no room for one. Two abreast come apart, or they would shut a street with two lanes */
export function release(t) {
  t.hold = null;
  t.own *= abs(t.lane) > 3.75 ? 0.75 : 1.1;
}

/** Put a wave on the road when the last one is behind you, and now and then somebody coming the other way.
 *  q: {b, face, road, lo, hi, pace, tow: can one sit in a slipstream here, clear(s, lat, dir): may a car appear there} */
export function crowd(camp, dt, q) {
  const { traffic, P } = camp.E,
    { gig } = camp,
    plan = PLANS[gig.now.rule],
    { b, face } = q,
    from = camp.flow?.on ? LATER : START,
    busy = camp.house?.busy(plan.share) ?? plan.share, // the house rule for traffic: the same patterns, closer together or further apart
    thick = busy / plan.share,
    most = round(traffic.length * busy);
  let ours = 0,
    theirs = 0,
    last = -1e9, // the furthest ahead on your side, and the other
    other = -1e9;
  for (const t of traffic) {
    if (!t.on) continue;
    const u = (t.s - b.s) * face;
    if (t.dir === face) (ours++, (last = max(last, u)));
    else (theirs++, (other = max(other, u)));
  }
  // an ordinary car of the old thirteen: no bus, no lorry, no police
  const free = traffic.filter(t => !t.on && !t.taken && !t.guise && t.len < 6 && camp.mix.slots.has(t)),
    fits = s => s > q.lo && s < q.hi,
    put = (t, s, lat, dir, own) => {
      Object.assign(t, {
        on: true,
        road: q.road,
        s,
        lat,
        lane: lat,
        hold: lat, // js/fartraffic.js: this one keeps its line
        own,
        v: own * dir,
        vl: 0,
        dir,
        brake: 0,
        ...hull(t),
        mass: t.ty.mass || (t.len < 3.6 ? 850 : 1350),
        yaw: 0,
        stun: 0,
        spin: 0,
        side: 0,
        mad: 0,
        jam: 0,
      });
      t.o.group.visible = true;
    };
  if (last < from - plan.rest / thick && Math.random() < dt * 4) {
    const next = plan.waves[gig.wave % plan.waves.length],
      kind = next === 'tow' && !q.tow ? 'one' : next,
      wide = max(...free.slice(0, 2).map(t => hull(t).wid), 1.5),
      w = wave(kind, { v: b.speed, pace: q.pace, flip: gig.wave % 2, width: b.width, wide, beat: P.beatLen }),
      at = w.cars.map(([u, lat]) => [b.s + face * (from + u), lat * face, u]).filter(([s, , u]) => fits(s) && from + u < END),
      whole = kind === 'pair' ? at.length === 2 : at.length > 0;
    if (whole && at.length <= free.length && ours + at.length <= max(4, most - 1) && at.every(([s, lat]) => q.clear(s, lat, face))) {
      for (const [s, lat] of at) put(free.shift(), s, lat, face, w.own);
      gig.wave++;
    }
  }
  if (other < END - plan.meet / thick && theirs < max(1, most - 4) && free.length && Math.random() < dt * 3) {
    const s = b.s + face * (END - 65 + Math.random() * 60),
      lat = (Math.random() < plan.inner ? 2.1 : 5.4) * face,
      t = free[floor(Math.random() * free.length)];
    if (fits(s) && q.clear(s, lat, -face)) put(t, s, lat, -face, q.pace * (0.95 + Math.random() * 0.3));
  }
}

/** A night begins: who is not close by goes home, behind the menu it was started from */
export function thin(camp) {
  const { traffic, S } = camp.E;
  for (const t of traffic)
    if (t.on && !t.parked && !t.taken && camp.mix.slots.has(t) && !((S.di < DOWN || t.road === S.road) && abs(t.s - camp.body.s) < 60))
      camp.drop(t);
}
