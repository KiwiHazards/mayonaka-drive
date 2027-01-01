// Traffic makes room for a siren: drivers ahead of one pull over to their kerb and slow down, those at a crossing let it by first.
// True for every police car that is after somebody, and for yours on a patrol. Asked by js/campaign.js for the ring and by js/city.js downtown.
// Not in the hot pursuit races and "Shake them": they were balanced without it, and in a race the police are on the tape of js/rewind.js.
// Nothing is drawn by chance in here and nothing is made while driving.
const { abs, max } = Math;

const HEAR = 95, // metres ahead of it
  BEHIND = -9, // and as far as this after it has gone by
  LATE = 38, // the same in a chase on the ring: at that speed they hear it late, and it keeps the odds of a chase what they were
  CROSS = 75, // metres before a crossing at which the other road is held
  MIN = 7; // m/s: one that hardly moves asks nobody for room
/** Metres towards the kerb: from the kerb lane, from the inner lane. And how much of their speed they keep, going the same way and coming */
export const GIVE = { kerb: 0.9, inner: 1.15, same: 0.68, coming: 0.82 };

const list = Array.from({ length: 12 }, () => ({ road: '', s: 0, v: 0, dir: 1 }));
let n = 0,
  hear = HEAR;
/** calm: no siren, but the cross traffic waits for it all the same (flow state) */
const add = (road, s, v, calm = false) => {
  if (n >= list.length || abs(v) < MIN) return;
  const o = list[n++];
  o.road = road;
  o.s = s;
  o.v = abs(v);
  o.dir = v < 0 ? -1 : 1;
  o.calm = calm;
};
/** Once a step, before the traffic moves: whose siren is on */
export function listen(camp) {
  n = 0;
  if (camp.flow?.on) add(camp.road, camp.body.s, camp.body.along(), true);
  const j = camp.job?.patrol ? camp.job : null;
  if (camp.ev && !j) return;
  if (j ? camp.mode !== 'run' || j.over : camp.police.state !== 'chase') return;
  hear = j || camp.E.S.di > 2 ? HEAR : LATE;
  if (j?.known) add(camp.road, camp.body.s, camp.body.along());
  for (const u of camp.police.units) {
    const h = u.h;
    if (u.busy && h.on && !h.out && !u.still && !(h.dead > 0) && u.lit > 0.5) add(h.road, h.s, h.along());
  }
}
/** How many are on the road just now: for tests */
export const heard = () => n;

const out = { aside: 0, slow: 1 };
/** What a car of the traffic does about it, or null. aside as in campaign.js and city.js: metres towards the middle, so less than 0 is to the kerb */
export function giveWay(road, s, lane, dir) {
  let near = null;
  for (let i = 0; i < n; i++) {
    const o = list[i];
    if (o.road !== road || o.calm) continue;
    const gap = (s - o.s) * o.dir;
    if (gap > BEHIND && gap < hear && (!near || o.dir === dir)) near = o;
  }
  if (!near) return null;
  out.aside = abs(lane) > 4 ? -GIVE.kerb : -GIVE.inner;
  out.slow = hear === LATE ? 0.94 : near.dir === dir ? GIVE.same : GIVE.coming;
  return out;
}
/** Downtown: is one about to go over the crossing at s of that road? */
export function crossing(road, s) {
  for (let i = 0; i < n; i++) {
    const o = list[i];
    if (o.road !== road) continue;
    const to = (s - o.s) * o.dir;
    if (to > -12 && to < max(CROSS, o.v * 3.2)) return true;
  }
  return false;
}
