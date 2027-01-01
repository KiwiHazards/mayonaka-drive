// The places of the big map come and go: one is built a piece at a time while the player drives towards it, and taken down
// again, with everything it had on the graphics card, when he is far away. The city, the pass and the parking garage are
// built once and kept, as they always were. What a place is: js/places.js. How one is built: js/districts/far.js.
import * as LOD from './lod.js';
import { packing, release, forget } from './pack.js';
import { tidy } from './mason.js';
import { JOINTS, ROAD, RAMPS, SWAP } from './net.js';
import { FAR, PLACES, isFar, apart } from './places.js';
import { CHUODO } from './chuodo.js';
import { chuodoSteps, chuodoSample } from './districts/chuodo.js';
import { WANGAN } from './wangan.js';
import { wanganSteps, wanganSample } from './districts/wangan.js';
import { DAIKOKU } from './daikoku.js';
import { daikokuSteps, daikokuSample } from './districts/daikoku.js';
import { TAMA } from './tama.js';
import { tamaSteps, tamaSample } from './districts/tama.js';
import { KUROKAMI } from './kurokami.js';
import { SHONAN } from './shonan.js';
import { shonanSteps, shonanSample } from './districts/shonan.js';
import { SHIBUYA } from './shibuya.js';
import { shibuyaSteps, shibuyaSample } from './districts/shibuya.js';
import { ASAKUSA } from './asakusa.js';
import { asakusaSteps, asakusaSample } from './districts/asakusa.js';
import { kurokamiSteps, kurokamiSample } from './districts/kurokami.js';

const BUILD = {
    [CHUODO]: chuodoSteps,
    [WANGAN]: wanganSteps,
    [DAIKOKU]: daikokuSteps,
    [TAMA]: tamaSteps,
    [KUROKAMI]: kurokamiSteps,
    [SHONAN]: shonanSteps,
    [SHIBUYA]: shibuyaSteps,
    [ASAKUSA]: asakusaSteps,
  },
  SAMPLE = {
    [CHUODO]: chuodoSample,
    [WANGAN]: wanganSample,
    [DAIKOKU]: daikokuSample,
    [TAMA]: tamaSample,
    [KUROKAMI]: kurokamiSample,
    [SHONAN]: shonanSample,
    [SHIBUYA]: shibuyaSample,
    [ASAKUSA]: asakusaSample,
  };
export const KEEP = 2, // places of the big map alive at once: the one you are in and one more
  LEAD = 420, // metres before the change of world at which building begins when standing still
  SPARE = 5.5, // and the seconds of driving added to that
  EASY = 3, // milliseconds a frame for building while there is time
  HURRY = 12, // and when the player is nearly there
  LATE = 30, // and when he stands where nothing is built yet: put there behind a fade, by an event or the map
  REST = 10, // seconds without building after which the room for it is let go
  AWAY = 20, // seconds out of a place before it may be taken down
  FRAME = 1; // what a step yields to say: no more this frame

/** How far it is along the player's road to where the world changes into place p, and whether he is driving towards it */
export function toJoint(p, road, s, face) {
  if (p.link) {
    // by a slip road: along the ring to its tip, then round to the middle of its covered bend
    const X = RAMPS.find(x => x.far && x.exit && x.other.ring === p.roads[0]);
    if (ROAD[road].ramp === X) return { d: X.mid - s, toward: face > 0 };
    if (road !== X.ring || s > X.n + 5) return { d: Infinity, toward: false };
    return { d: X.n - s + X.mid - X.un, toward: face > 0 };
  }
  if (p.street) {
    // by a slip road off a street downtown: along the street to its last crossing, then to the middle of the covered bend
    const X = RAMPS.find(x => x.out && x.ring === p.roads[0]);
    if (ROAD[road].ramp === X && road === X.rc.id) return { d: X.mid - X.rc.u0 - s, toward: face > 0 };
    if (road !== X.street) return { d: Infinity, toward: false };
    return { d: X.cross - s + X.mid, toward: face > 0 };
  }
  const J = p.join && JOINTS.find(j => j.id === p.join.joint);
  if (!J) return { d: Infinity, toward: false };
  const end = p.join.by === 'end';
  if (!(end ? J.starts : J.ends).includes(road)) return { d: Infinity, toward: false };
  return end ? { d: s - SWAP, toward: face < 0 } : { d: ROAD[road].len - SWAP - s, toward: face > 0 };
}
/** From how far off a place must be begun at speed v (m/s): the heavier, the earlier */
export const leadOf = (p, v) => LEAD + v * SPARE * Math.max(1, (p.heavy || 300) / 300);

/** scene, world: the list of built places by number. warm(w, piece): draws one piece once, out of sight. compile(w): readies its shaders.
 *  now(): {S, camp}. dress(di, w): steps for what the campaign puts there when the place stands */
export function createWorlds({ scene, world, warm, compile, draw, now, memory, dress }) {
  const S = () => now().S;
  const jobs = {},
    spare = {},
    seen = {},
    clock = { t: 0, busy: null }, // busy: when something was last built, until the room for building is let go
    stats = { built: 0, dropped: 0, longest: 0, last: null };
  /** New meshes of a place: their thinner lists, their colours packed, the page's copy let go once they are on the card */
  function* finish(w, list) {
    const root = { traverse: f => list.forEach(o => o.traverse(f)) };
    for (const o of list) {
      LOD.tag(w.group, o);
      yield;
    }
    yield* packing(root);
    release(root);
  }
  /** Each piece once onto the card, out of sight */
  function* upload(w, di, list) {
    for (const o of list) {
      if (world[di] !== w) return;
      // all of its buffers go over, but only one triangle is drawn for it
      const whole = [];
      o.traverse(m => {
        const g = m.geometry;
        if (!g || whole.some(w => w[0] === g)) return; // (one shape may be there several times)
        whole.push([g, g.drawRange.start, g.drawRange.count]);
        g.setDrawRange(0, 3);
      });
      warm(w, o);
      for (const [g, from, count] of whole) g.setDrawRange(from, count);
      yield;
    }
  }
  function* steps(di) {
    const w = yield* BUILD[di]();
    yield* finish(w, [...w.group.children]);
    w.group.visible = false;
    w.far = true;
    scene.add(w.group);
    world[di] = w; // from here on it can be driven into; what follows only keeps the first frame there short
    stats.built++;
    yield FRAME;
    w.group.visible = true; // only what can be seen is made ready
    compile(w);
    w.group.visible = S().di === di;
    for (let i = 0; i < 30; i++) yield FRAME;
    yield* upload(w, di, [...w.group.children]);
    // a long road: the parts farther on, while the player is on his way to them
    for (let r = w.more?.next(); r && !r.done; r = w.more.next()) {
      if (world[di] !== w) return;
      if (!Array.isArray(r.value)) {
        yield r.value;
        continue;
      }
      yield* finish(w, r.value);
      for (const o of r.value) {
        o.visible = false;
        w.group.add(o);
      }
      yield* upload(w, di, r.value);
      for (const o of r.value) o.visible = true;
      w.added?.(r.value);
      w.built = (w.built || 1) + 1;
      if (dress) yield* dress(di, w);
    }
    if (dress && world[di] === w) yield* dress(di, w, true);
  }
  const job = di => (jobs[di] ||= { gen: steps(di), done: false, steps: 0, frames: 0, ms: 0, longest: 0, slow: [0, 0] });
  /** Some of the work, for at most `ms` milliseconds */
  function work(di, ms) {
    const j = job(di),
      t0 = performance.now();
    let t = t0;
    clock.busy = clock.t;
    while (!j.done) {
      const r = j.gen.next(),
        was = t;
      j.steps++;
      j.done = r.done;
      t = performance.now();
      if (t - was > j.slow[1]) j.slow = [j.steps, t - was]; // the one piece that took longest: nothing can make a frame shorter than this
      if (r.value === FRAME || t - t0 >= ms) break;
    }
    j.frames++;
    j.ms += t - t0;
    j.longest = Math.max(j.longest, t - t0);
    if (j.done) stats.last = { di, steps: j.steps, frames: j.frames, ms: j.ms, longest: j.longest, slow: j.slow };
    stats.longest = Math.max(stats.longest, t - t0);
    return j.done;
  }
  /** Take a place down: off the scene, and everything it had on the card given back */
  function drop(di) {
    const w = world[di];
    delete jobs[di];
    if (!w || !w.far) return false;
    world[di] = undefined;
    scene.remove(w.group);
    LOD.untag(w.group);
    const mats = new Set([w.mat, ...(w.mats || []), ...(w.rms || [w.rm])]),
      geos = new Set();
    w.group.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      for (const g of o.userData.lod || []) geos.add(g);
      if (o.material) mats.add(o.material);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) {
      const twin = forget(m);
      if (twin) mats.add(twin);
    }
    for (const m of mats) {
      if (m.userData.kept) continue; // its program is wanted again next time (js/districts/far.js)
      m.uniforms?.uPal?.value?.dispose?.();
      if (m.uniforms?.uPal && !spare[di]) {
        // one material of the first visit stays, without its table: it holds the program the next visit would have to make again
        spare[di] = m;
        continue;
      }
      m.dispose();
    }
    for (const t of w.owns || []) t.dispose();
    w.gone?.();
    w.lights.length = 0;
    stats.dropped++;
    return true;
  }
  return {
    stats,
    jobs,
    /** The place, finished at once if it is not there yet: for arriving before it was ready, tests and stills */
    build(di) {
      const j = job(di);
      while (!world[di]) {
        j.done = j.gen.next().done;
        j.steps++;
      }
      return world[di];
    },
    drop,
    /** When the campaign opens: the shaders only these places have, so that no visit has to wait for one */
    prime() {
      if (stats.primed) return;
      stats.primed = true;
      for (const p of FAR) {
        const g = SAMPLE[p.di]?.();
        if (!g) continue;
        draw(g);
        g.children[0].geometry.dispose();
      }
    },
    /** Is anything still being built? */
    get busy() {
      return Object.values(jobs).some(j => !j.done);
    },
    /** Once a frame: begin what lies ahead, go on with what is begun, take down what is far behind */
    tend(dt = 0) {
      const { S, camp } = now();
      if (!S.camp || !camp) {
        // casual mode never sees them
        for (const p of FAR) if (world[p.di] && S.di !== p.di && !S.photo) drop(p.di);
        return;
      }
      const T = (clock.t += dt);
      const roam = ((camp.mode === 'roam' && !camp.ev) || camp.ev?.grand) && !camp.jump?.on, // (the grand loop drives into them during the event)
        b = camp.body,
        face = Math.cos(b.psi) < 0 ? -1 : 1;
      let turn = null; // two places ahead at once (the end of Shinjuku): they take turns, so that a frame carries the work of one
      for (const p of FAR) {
        const j = jobs[p.di];
        if (S.di === p.di) {
          seen[p.di] = T;
          if (j && !j.done) work(p.di, (world[p.di]?.lacks ? world[p.di].lacks(camp.mainS) : world[p.di]?.reach < b.s + 900) ? LATE : EASY);
          continue;
        }
        const hop = PLACES[S.di]?.hops?.[p.di], // (from one place of the big map to the next, by a slip road of their own)
          { d, toward } = hop
            ? hop(camp.road, b.s, face)
            : S.di > 5 || !ROAD[camp.road]
              ? { d: Infinity, toward: false }
              : toJoint(p, camp.road, b.s, face),
          lead = leadOf(p, b.speed);
        if (PLACES[S.di]?.holds?.includes(p.di) && world[p.di]) seen[p.di] = T; // the only way out of here leads through it
        if (j && !j.done) {
          if (d / Math.max(b.speed, 8) < 2.5) work(p.di, HURRY);
          else if (!turn) turn = p.di;
          else if (jobs[turn].frames > j.frames) turn = p.di;
        } else if (!world[p.di] && roam && ((toward && d < lead) || d < 300)) {
          seen[p.di] = T;
          work(p.di, EASY);
        } else if (world[p.di] && T - (seen[p.di] ?? -1e9) > AWAY && (apart(S.di, p.di) > 1 || d > lead + 600)) drop(p.di);
      }
      if (turn) work(turn, EASY);
      if (clock.busy !== null && T - clock.busy > REST) {
        // nothing more to build for now: the arrays that were used again and again go too
        clock.busy = null;
        tidy();
        LOD.tidy();
      }
      // never more than KEEP of them: the farthest goes, then the one not seen for longest
      const alive = FAR.filter(p => world[p.di] && p.di !== S.di);
      while (alive.length > KEEP - (isFar(S.di) ? 1 : 0)) {
        alive.sort((x, y) => apart(S.di, y.di) - apart(S.di, x.di) || (seen[x.di] ?? 0) - (seen[y.di] ?? 0));
        drop(alive.shift().di);
      }
    },
    /** What is on the card now: for the tests */
    memory: () => ({ ...memory(), places: PLACES.filter(p => world[p.di]).map(p => p.id) }),
  };
}
