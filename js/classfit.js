// Quick downgrade: the strongest set of parts for each class, from parts already bought, for the garage's Tune screen and the card of an
// event that wants a weaker car. Pure (Node too, tools/classfit.mjs): it only reads the career, `wear` fits through fitPart, for nothing.
// The badge says which class a set is in. Which set in that class is the strongest is measured, not read off the badge: a lap of the loop
// and ten blocks of city streets, so that grip and brakes count as they do on the road, with gear changes, turbo lag, nitro, hidden parts and the weight of tougher parts (js/guard.js).
import { CLASSES, PART_IDS, CAR_STATS, classOf, shown, specOf, strength } from './career.js';
import { Body, profile } from './drive.js';
import { bendAt, LAP } from './gen.js';
import { withMods } from './stash.js';
import { weight } from './guard.js';

const DT = 0.05,
  KEEP = 60, // sets of a class that are measured, out of all there are
  SWAP = 'swap',
  BLOCK = 260, // metres from one street corner to the next
  TURN = 25, // metres of road in a corner
  ROUND = 1 / 17, // how tight it is
  LONG = LAP + 10 * BLOCK,
  bend = s => (s < LAP ? bendAt(s) : (s - LAP) % BLOCK > BLOCK - TURN ? ROUND : 0);

/** Seconds for the loop and the streets, from a rolling start: a good driver, dry, no traffic, nitro spent wherever there is room to go faster */
export function lapOf(spec) {
  const want = profile(spec, bend, LONG, { skill: 0.9 }),
    b = new Body(spec),
    top = spec.gears.length,
    hold = spec.grip * 9.81 * (spec.drive === 'awd' ? 1 : 0.66);
  let v = Math.min(want[0], 30),
    s = 0,
    t = 0,
    shift = 0,
    boost = 0,
    nitro = spec.nitro;
  b.gear = 1;
  while (s < LONG && t < 600) {
    const go = want[Math.floor(s / 5) % want.length];
    if (v >= go) {
      v = go;
      boost *= Math.exp(-DT * 5);
      nitro = Math.min(spec.nitro, nitro + DT * 0.06);
    } else {
      if (shift > 0) shift -= DT;
      else if (b.gear < top && v > spec.gears[b.gear - 1] * 0.975) {
        b.gear++;
        shift = spec.shift;
      }
      while (b.gear > 1 && v < spec.gears[b.gear - 2] * 0.84) b.gear--;
      boost += ((shift > 0 ? 0 : 1) - boost) * (1 - Math.exp(-DT * (shift > 0 ? 5 : 2.1)));
      let f = shift > 0 ? 0 : b.pull(v) * (1 - 0.32 * spec.turbo * (1 - boost));
      if (nitro > 0 && go - v > 2) {
        f += (0.42 * spec.power) / Math.max(v, 24) + spec.mass * 1.3;
        nitro = Math.max(0, nitro - DT);
      } else nitro = Math.min(spec.nitro, nitro + DT * 0.06);
      v = Math.min(go, v + (Math.min(f / spec.mass, hold) - (spec.drag * v * v) / spec.mass - 0.16) * DT);
    }
    s += v * DT;
    t += DT;
  }
  return t - (s - LONG) / v; // to the metre, not to the step
}

const rank = c => CLASSES.indexOf(c);
/** Everything the answer depends on: the same garage is worked out once */
const keyOf = (id, have, mods, kg) => JSON.stringify([id, PART_IDS.map(p => have[p]), have.swap, mods, kg]);
const memo = new Map();

/** The strongest set of each class a car can be in: [{ cls, pi, parts, time }], weakest class first */
function search(id, have, mods, kg) {
  const spec = parts => {
      const s = withMods(specOf(id, parts), mods);
      return kg ? { ...s, mass: s.mass + kg } : s;
    },
    times = new Map(),
    clean = lv => Object.fromEntries(Object.entries(lv).filter(([, n]) => n)),
    time = parts => {
      const k = [...PART_IDS, SWAP].map(p => parts[p] || 0).join('');
      if (!times.has(k)) times.set(k, lapOf(spec(parts)));
      return times.get(k);
    },
    clsOf = parts => rank(classOf(shown(strength(id, parts, mods)))),
    best = [];
  const offer = (parts, only) => {
    const c = clsOf(parts);
    if (only != null && c !== only) return false;
    const t = time(parts);
    if (best[c] && t >= best[c].time - 1e-6) return false;
    best[c] = { cls: CLASSES[c], parts: clean(parts), time: t };
    return true;
  };
  for (let swap = 0; swap <= (have.swap ? 1 : 0); swap++) {
    // what each level adds hardly depends on the other parts: add that up for every set there is, and measure the most promising ones
    const mid = Object.fromEntries(PART_IDS.map(p => [p, have[p] >> 1])),
      base = { ...(swap ? { swap } : null) },
      zero = strength(id, base, mods),
      at = time({ ...base, ...mid });
    let sets = [{ raw: zero, t: at, lv: {} }];
    for (const p of PART_IDS) {
      const ways = [];
      for (let n = 0; n <= have[p]; n++)
        ways.push({ n, raw: strength(id, { ...base, [p]: n }, mods) - zero, t: time({ ...base, ...mid, [p]: n }) - at });
      const bins = new Map();
      for (const s of sets)
        for (const w of ways) {
          const raw = s.raw + w.raw,
            t = s.t + w.t,
            k = Math.round(raw / 2),
            bin = bins.get(k) || bins.set(k, []).get(k);
          if (bin.length === 6 && t >= bin[5].t) continue;
          bin.push({ raw, t, lv: { ...s.lv, [p]: w.n } });
          bin.sort((a, b) => a.t - b.t);
          if (bin.length > 6) bin.pop();
        }
      sets = [...bins.values()].flat();
    }
    const pools = CLASSES.map(() => []);
    for (const s of sets) {
      const parts = { ...base, ...s.lv };
      pools[clsOf(parts)].push({ parts, t: s.t });
    }
    for (const pool of pools) for (const x of pool.sort((a, b) => a.t - b.t).slice(0, KEEP)) offer(x.parts);
  }
  // then one level more here, one less there, for as long as that is faster
  for (let c = 0; c < best.length; c++) {
    for (let better = !!best[c], n = 0; better && n < 12; n++) {
      better = false;
      const from = best[c].parts;
      for (const p of PART_IDS)
        for (const q of PART_IDS)
          for (const [dp, dq] of p === q
            ? [
                [1, 0],
                [-1, 0],
              ]
            : [
                [1, -1],
                [1, -2],
                [2, -1],
              ]) {
            const a = (from[p] || 0) + dp,
              b = (from[q] || 0) + dq;
            if (a < 0 || a > have[p] || b < 0 || b > have[q]) continue;
            better = offer({ ...from, [q]: b, [p]: a }, c) || better;
          }
    }
  }
  // at the top nothing has to come off: everything there is, as with "Put your best parts back" (js/upgrades.js)
  const all = clean(have),
    c = clsOf(all);
  best[c] = { cls: CLASSES[c], parts: all, time: time(all) };
  return best.filter(Boolean);
}

/**
 * What to offer for a car: one set per class, the strongest class first: { cls, parts, rating, time, changes, fitted }. Empty for the cars
 * nobody sells, a car that is not yours, and one that has nothing to take off.
 */
export function stages(career, id) {
  if (!career.owns(id) || CAR_STATS[id].myth) return [];
  const have = Object.fromEntries([...PART_IDS, SWAP].map(p => [p, career.ownedLevel(id, p)]));
  if (!Object.values(have).some(n => n)) return [];
  const mods = career.mods(id),
    kg = weight(career.state.cars[id]),
    key = keyOf(id, have, mods, kg);
  if (!memo.has(key)) {
    if (memo.size > 40) memo.clear();
    memo.set(key, search(id, have, mods, kg));
  }
  return memo
    .get(key)
    .map(x => {
      const changes = [...PART_IDS, SWAP]
        .map(p => ({ part: p, from: career.level(id, p), to: x.parts[p] || 0 }))
        .filter(c => c.from !== c.to);
      return { ...x, rating: career.ratingOf(id, x.parts), changes, fitted: !changes.length };
    })
    .reverse();
}
/** The strongest set for an event with an upper class, or null when the car is allowed as it is or cannot get down that far */
export function setFor(career, id, cls) {
  if (!cls || !career.owns(id) || rank(career.rating(id).class) <= rank(cls)) return null;
  return stages(career, id).find(x => rank(x.cls) <= rank(cls)) || null;
}
/** Fit a set from `stages`. Free, and everything taken off stays with the car */
export function wear(career, id, x) {
  for (const c of x.changes) {
    const r = career.fitPart(id, c.part, c.to);
    if (!r.ok) return r;
  }
  return { ok: true };
}
