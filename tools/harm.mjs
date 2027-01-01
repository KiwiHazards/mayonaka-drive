// node tools/harm.mjs : the damage of police cars and racers (js/harm.js) without the game. Where a blow goes, how many it takes, what the
// damage does to the car, who is out and when, and that it never does more or less than it should over random blows. Exits with 1.
import { readFileSync } from 'node:fs';
import { COOKED, live, BRINK, WORSE, bruise, sap, LEFT, PARTS, whole, health, settle, force, strike, wear, crush, cool, keep, SHRUG, SLAM, ONCE, SPIKES, STOUT,
  BOSS, LOCK, KIT, patch, patchable } from '../js/harm.js';
import { GUARDS, GEAR_IDS, gear } from '../js/guard.js';

let bad = 0;
const ok = (c, what, more = '') => {
  if (!c) bad++;
  if (!c || process.env.SHOW) console.log(c ? 'ok  ' : 'FAIL', what, more);
};
const apart = h => cool(h, ONCE + 0.01); // the next blow is another one
const blows = (v, by, f, r, tough = 1) => {
  const h = whole();
  for (let n = 1; n < 100; n++) {
    if (strike(h, force(v, by, tough), f, r)) return n;
    apart(h);
  }
  return Infinity;
};

// ---- a whole car is the car it always was
const w = whole();
ok(PARTS.every(k => w[k] === 0) && !w.out && health(w) === 1, 'a whole car has nothing');
ok(w.pull === 1 && w.hold === 1 && w.pace === 1 && w.veer === 0, 'and drives exactly as before');
ok(health(null) === 1 && health(undefined) === 1, 'somebody nothing can hurt counts as whole');
ok(!wear(null, 'engine', 1), 'and nothing happens to him');

// ---- small knocks do nothing
for (const by in SHRUG) ok(force(SHRUG[by], by) === 0 && force(SHRUG[by] + 1, by) > 0, `${by}: nothing up to ${SHRUG[by]} m/s`);
ok(force(20, 'player', 0) === 0, 'and nothing at all to an armoured car');
ok(force(12, 'mate') < force(12, 'wall') && force(12, 'wall') < force(12, 'player'), 'yours count most, those of colleagues least');

// ---- where it lands
const at = (f, r) => {
  const h = whole();
  strike(h, 0.5, f, r, true);
  return h;
};
for (const [f, r, skin, wheel] of [
  [1, 0.5, 'front', 'fr'],
  [1, -0.5, 'front', 'fl'],
  [-1, 0.5, 'rear', 'rr'],
  [-1, -0.5, 'rear', 'rl'],
  [0.3, 1, 'right', 'fr'],
  [-0.3, 1, 'right', 'rr'],
  [0.3, -1, 'left', 'fl'],
  [-0.3, -1, 'left', 'rl'],
]) {
  const h = at(f, r),
    most = (list, k) => list.every(x => x === k || h[x] < h[k]);
  ok(most(['front', 'rear', 'left', 'right'], skin) && most(['fl', 'fr', 'rl', 'rr'], wheel), `a blow at ${f}, ${r}: ${skin} and ${wheel}`, JSON.stringify(h));
  ok(h.hit === 1, 'counted once as yours');
}
ok(at(1, 0).fl === at(1, 0).fr, 'square on the nose: both front wheels alike');
ok(at(1, 0).engine > at(1, 0).frame && at(-1, 0).frame > at(-1, 0).engine && at(0, 1).frame > at(0, 1).engine, 'the engine is in front, the rest goes to the frame');

// ---- one blow lasts several steps
{
  const h = whole();
  for (let i = 0; i < 6; i++) {
    strike(h, 0.3, 1, 0, true);
    cool(h, 1 / 60);
  }
  ok(h.hit === 1 && Math.abs(h.engine - at(1, 0).engine * 0.6) < 1e-9, 'six steps of the same blow are one', h.engine);
  strike(h, 0.5, 1, 0, true);
  ok(h.hit === 1 && h.engine < 0.35, 'and harder all at once only by what it is harder', h.engine.toFixed(3));
  apart(h);
  strike(h, 0.3, 1, 0, true);
  ok(h.hit === 2, 'later it is another one');
}

// ---- what it does to the car
{
  const h = whole();
  h.engine = 0.8;
  settle(h);
  ok(h.pull < 0.6 && h.hold === 1 && h.veer === 0, 'a bad engine has no power');
  whole(h);
  h.fr = 0.8;
  settle(h);
  ok(h.veer > 0 && h.hold < 1 && h.pull === 1, 'a bad wheel at the front right drags to the right');
  ok(health(h) === 1, 'one wheel alone puts nobody out');
  h.fl = 1;
  ok(Math.abs(health(h) - 0.2) < 1e-9, 'the second one does');
  whole(h);
  ok(health(h) === 1 && h.pull === 1, 'made whole again');
}

// ---- how many it takes: the balance, in plain numbers
{
  const h = whole();
  const shoves = part => {
    const h = whole();
    let n = 1;
    while (!strike(h, SLAM * part, 0.3, 1, true)) {
      n++;
      apart(h);
    }
    return n;
  };
  ok(shoves(1) === 3, 'a police car: shoved into a wall three times and it is out', shoves(1));
  ok(shoves(STOUT) === 5, 'a rival: five takedowns', shoves(STOUT));
  ok(shoves(BOSS) === 9, 'a boss: nine', shoves(BOSS));
  const n = blows(9, 'player', 1, 0),
    side = blows(9, 'player', 0, 1),
    tail = blows(9, 'player', -1, 0);
  ok(n >= 2 && n <= 4 && side >= 2 && side <= 5 && tail >= 2 && tail <= 4, `your blows at 9 m/s: nose ${n}, side ${side}, tail ${tail}`);
  ok(blows(9, 'player', 1, 0, 0.3) > n * 1.8, `the heavy unit takes ${blows(9, 'player', 1, 0, 0.3)}`);
  ok(blows(40, 'wall', 1, 0) === 1, 'a wall at 40 m/s is the end at once');
  ok(blows(6, 'mate', 1, 0) === Infinity, 'colleagues leaning on each other never hurt');
  let s = 0;
  const t = whole();
  while (!wear(t, 'wheels', SPIKES)) s++;
  ok(s + 1 === 4, 'four strips of spikes', s + 1);
  ok(Math.ceil(1 / LOCK) > 6, 'an engine lock alone is no way to win');
}

// ---- random blows: only ever down, never out of 0 to 1, out is out, the tape brings it all back
let seed = +(process.env.SEED || 1);
const chance = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
const tape = back => ({ back, i: 0, list: [], num(o, k) { back ? (o[k] = this.list[this.i++]) : this.list.push(o[k]); }, bool(o, k) { back ? (o[k] = !!this.list[this.i++]) : this.list.push(o[k] ? 1 : 0); } });
for (let n = 0; n < 3000; n++) {
  const h = whole();
  let kept = null,
    was = null,
    last = 1;
  for (let i = 0; i < 40; i++) {
    const kind = chance();
    if (kind < 0.8) strike(h, force(chance() * 25, ['player', 'ram', 'wall', 'car', 'mate'][Math.floor(chance() * 5)], chance() * 1.2), chance() * 2 - 1, chance() * 2 - 1, chance() < 0.5);
    else if (kind < 0.95) wear(h, chance() < 0.5 ? 'wheels' : 'engine', chance() * 0.2, true);
    else if (kind < 0.955) crush(h);
    cool(h, chance() * 0.6);
    const now = health(h);
    if (!(now <= last && now >= 0) || h.out !== now <= 0 || !PARTS.every(k => h[k] >= 0 && h[k] <= 1) || !(h.pull > 0.4 && h.hold > 0.7 && h.pace > 0.5)) {
      ok(false, `run ${n}, blow ${i}`, JSON.stringify(h));
      break;
    }
    last = now;
    if (i === 15) {
      kept = tape(false);
      keep(kept, h);
      was = JSON.stringify(h);
    }
  }
  const back = tape(true);
  back.list = kept?.list || [];
  if (kept) {
    keep(back, h);
    if (JSON.stringify(h) !== was) ok(false, `run ${n}: the tape`, `${was} ${JSON.stringify(h)}`);
  }
  if (bad > 10) break;
}
// ---- the player's own car where it cannot be wrecked, and where it can
{
  const h = whole();
  bruise(h, 2.5, 1, 0);
  ok(health(h) === 1, 'your own car: a brush does nothing');
  bruise(h, 12, 0.2, 1);
  ok(h.right > 0.1 && h.right > h.left && health(h) > 0.4, 'a hard blow on the right marks the right', JSON.stringify(h));
  for (let i = 0; i < 60; i++) {
    apart(h);
    bruise(h, 40, i % 3 ? 1 : -1, 0);
    sap(h, 'wheels', SPIKES);
  }
  const n = h.hit;
  apart(h);
  bruise(h, 12, 1, 0);
  bruise(h, 12, 1, 0);
  bruise(h, 1, 1, 0);
  ok(h.hit === n + 1, 'one blow counts once, a brush not at all');
  ok(!h.out && health(h) > 0 && PARTS.every(k => h[k] <= LEFT), 'and it is never out', JSON.stringify(h));
  const own = (v, f, r, how = 'any') => {
    const h = whole();
    let n = 1;
    while (!bruise(h, v, f, r, how).out && n < 99) {
      n++;
      apart(h);
    }
    return n;
  };
  ok(own(60, 1, 0) === 4, 'four crashes at full speed wreck it, never one', own(60, 1, 0));
  ok(own(12, 1, 0) >= 6 && own(12, 0, 1) >= 6, `at 12 m/s: nose ${own(12, 1, 0)}, side ${own(12, 0, 1)}`);
}
// ---- your own car limps on: what ends it, and what does not
{
  const own = (v, f, r, how) => {
    const h = whole();
    let n = 1;
    while (!bruise(h, v, f, r, how).out && n < 60) (n++, apart(h));
    return n;
  };
  ok(own(60, 1, 0, 'last') === 5, 'at full speed the fifth ends it', own(60, 1, 0, 'last'));
  ok(own(9, 1, 0, 'last') === 60 && own(9, 0, 1, 'last') === 60, 'light crashes never do');
  ok(own(60, 1, 0, 'never') === 60, "'never': it limps on for ever");
  const h = whole();
  for (let i = 0; i < 20; i++) (sap(h, 'wheels', SPIKES, 'last'), sap(h, 'engine', LOCK, 'last'));
  ok(!h.out && h.fl === BRINK && h.engine === BRINK && h.pull > 0.4, 'no wheel, spike or lock ends it', JSON.stringify(h));
}
// ---- what it feels like
{
  const now = { v: 40, steer: 0, brake: 0, load: 1 },
    drive = (hurt, n = {}, sec = 60, faults, spread) => {
      const h = Object.assign(whole(), hurt);
      let miss = 0,
        slip = 0;
      for (let i = 0; i < sec * 60; i++) {
        live(h, 1 / 60, { ...now, ...n }, faults, spread);
        miss += h.miss;
        slip += h.slips;
      }
      return { h, miss: miss / sec / 60, slip: slip / sec / 60 };
    },
    zero = h => !h.slop && !h.off && !h.jerk && !h.swerve && !h.scuff && h.bite === 1 && h.spark === 1 && !h.leak && !h.flat && !h.fade;
  ok(zero(drive({}, { brake: 1, steer: 1 }).h), 'a whole car: nothing');
  const all = { engine: 0.6, gearbox: 0.9, brakes: 0.8, steering: 0.9, fl: 0.5, front: 0.7 },
    a = drive(all),
    b = drive(all);
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same drive twice is the same');
  ok(a.miss > 0.02 && a.miss < 0.25 && a.slip > 0.03 && a.slip < 0.3, `misses ${a.miss.toFixed(3)}, slips ${a.slip.toFixed(3)} of the time`);
  ok(a.h.engine > 0.6 && a.h.fl > 0.6, 'oil and air go on the way', `${a.h.engine} ${a.h.fl}`);
  const far = drive(all, {}, 900).h;
  ok(far.engine === WORSE && far.fl === WORSE && !far.out, 'but not for ever');
  const still = drive(all, {}, 900, 1, false).h;
  ok(still.engine === 0.6 && still.fl === 0.5, 'and not when switched off');
  const none = drive(all, { brake: 1, steer: 0.5 }, 9, 0, false).h;
  ok(!none.slop && !none.off && !none.jerk && !none.swerve && none.bite === 1 && none.spark === 1, 'faults 0: none is felt');
  const stop = drive(all, { brake: 1 }, 5).h;
  ok(stop.fade > 0.9 && stop.bite < 0.65 && stop.swerve < 0, 'brakes get hot and pull to the bad side', `${stop.fade} ${stop.swerve}`);
  const left = drive(all, { steer: 0.5 }, 1).h;
  ok(Math.abs(left.slop + 0.09) < 1e-9 && left.off < 0, 'steering: loose, and crooked to the bad side', `${left.slop} ${left.off}`);
  ok(drive({ brakes: 1 }, { brake: 1 }, 3).h.swerve === 0 && drive({ fl: 0.7, fr: 0.7 }).h.off === 0, 'even damage does not pull');
}
// ---- it draws no chance and knows nothing of the game
const text = readFileSync(new URL('../js/harm.js', import.meta.url), 'utf8');
ok(!/^import|Math\.random/m.test(text), 'no imports, no chance');
// ---- suspension, driveline, tank and wiring, fire, and the seams of js/kintsugi.js (`kin`)
{
  const run = (hurt, n = {}, sec = 30, kin) => {
      const h = Object.assign(whole(), hurt, { kin });
      let hold = 0,
        spark = 0,
        dark = 0,
        burnt = 0;
      const m = sec * 60;
      for (let i = 0; i < m; i++) {
        live(h, 1 / 60, { v: 45, steer: 0, brake: 0, load: 1, side: 0, ...n });
        ((hold += h.hold / m), (spark += h.spark / m), (dark += h.dark / m), (burnt = Math.max(burnt, h.fire)));
      }
      return { h, hold, spark, dark, burnt };
    },
    old = Object.assign(whole(), { damper: 1, shaft: 1, tank: 1, wires: 1 });
  settle(old);
  ok(health(old) === 1 && old.pull === 1 && old.hold === 1 && old.pace === 1 && old.lame === 0, 'the four new parts leave police and rivals alone');
  ok(at(1, 0).wires > at(-1, 0).wires && at(-1, 0).tank > at(0, 1).tank && at(0, 1).damper > at(1, 0).damper, 'nose: wiring, tail: tank, side: suspension');
  ok(run({ damper: 1 }).hold < 0.97, 'tired dampers cost grip');
  ok(run({ shaft: 1 }).spark < 0.85 && run({ shaft: 1 }).h.jerk !== 0, 'a bent shaft eats power');
  ok(run({ wires: 1 }).dark > 0.05 && run({ wires: 1 }).dark < 0.2, 'broken wiring cuts out now and then', run({ wires: 1 }).dark);
  ok(run({ tank: 1 }, { side: 1 }).spark < 0.5 && run({ tank: 1 }).spark > 0.999 && run({ tank: 1 }).h.drip, 'a holed tank starves in corners and leaks');
  const f = run({ tank: 0.7, engine: 0.6 }, {}, 60);
  ok(f.burnt > 0.9 && f.h.fire === 0 && f.h.engine > 0.75 && f.h.engine <= COOKED && !f.h.out, 'a fire: once, it hurts, and it never ends the car', f.h.engine);
  const g = Object.assign(whole(), { tank: 0.7, engine: 0.6 });
  for (let i = 0; i < 420; i++) live(g, 1 / 60, { v: 40, steer: 0, brake: 0, load: i < 60 ? 1 : 0 });
  ok(g.fire === 0 && g.blaze === 0, 'off the gas it goes out');
  ok(run({ tank: 0.7 }).burnt === 0, 'no fire on a sound engine');
  // each seam does something
  const hit = (kin, v = 12, f = 1, r = 0, hurt = {}, how = 'last') => bruise(Object.assign(whole(), hurt, { kin }), v, f, r, how);
  ok(hit({ skin: 1.5 }).engine < hit().engine && hit({ skin: 1.5 }, 5).front === 0, 'thick skin');
  ok(hit({ deeper: 0.4 }, 12, 1, 0, { front: 1 }).engine < hit(null, 12, 1, 0, { front: 1 }).engine, 'crumple zones');
  ok(hit({ side: 0.75 }, 12, 0, 1).right < hit(null, 12, 0, 1).right && hit({ side: 0.75 }).front === hit().front, 'side beams');
  ok(hit({ most: 0.75 }, 60).engine < hit(null, 60).engine, 'strong bones');
  const end = { engine: BRINK, frame: BRINK };
  ok(hit(null, 60, 1, 0, end).out && !hit({ again: 1 }, 60, 1, 0, end).out && hit({ again: 1 }, 60, 1, 0, end).agains === 1, 'once more');
  ok(hit({ again: 1 }, 60, 1, 0, { ...end, agains: 1 }).out, 'but only once');
  ok(hit({ wind: 1 }, 20, 1, 0, { engine: 0.74 }).engine === 0.5, 'second wind');
  const with_ = (hurt, kin, n, sec) => [run(hurt, n, sec), run(hurt, n, sec, kin)];
  let [a, b] = with_({ wires: 1, engine: 0.9 }, { miss: 0.5 });
  ok(b.spark > a.spark, 'spare spark');
  [a, b] = with_({ engine: 0.55 }, { oil: true });
  ok(a.h.engine > 0.6 && b.h.engine === 0.55, 'closed oil circuit');
  [a, b] = with_({ engine: 0.9 }, { floor: 0.75 });
  ok(a.h.pull < 0.6 && b.h.pull === 0.75, 'limp home');
  [a, b] = with_({ steering: 1, fl: 0.9 }, { play: 0.5 }, { steer: 0.5 });
  ok(Math.abs(b.h.off) < Math.abs(a.h.off) && Math.abs(b.h.slop) < Math.abs(a.h.slop), 'firm hands');
  [a, b] = with_({ fl: 0.5 }, { seal: true });
  ok(a.h.flat && a.h.fl > 0.5 && !b.h.flat, 'sealant');
  [a, b] = with_({ brakes: 0.9 }, { fade: 0.5 }, { brake: 1, load: 0 }, 2);
  ok(b.h.fade < a.h.fade, 'cold brakes');
  [a, b] = with_({ frame: 0.9, damper: 0.9 }, { keel: 0.5 });
  ok(b.hold > a.hold, 'level keel');
  [a, b] = with_({ fl: 0.9 }, { rim: 0.35 });
  ok(b.h.lame < a.h.lame / 2, 'on the rims');
  [a, b] = with_({ tank: 0.7, engine: 0.6 }, { bottle: true });
  ok(b.burnt > 0 && b.burnt < 0.3 && b.h.engine < a.h.engine, 'fire bottle');
  [a, b] = with_({ front: 0.9, gearbox: 0.9 }, { tape: true, mend: true }, {}, 90);
  ok(b.h.front === 0.5 && b.h.gearbox === 0.4 && a.h.gearbox === 0.9, 'tape, and mending as you go');
  const boil = kin => {
    const h = Object.assign(whole(), { cooler: 1, kin });
    for (let i = 0; i < 900; i++) cool(h, 1 / 60, 1);
    return h;
  };
  ok(boil({ heat: 0.5 }).heat < boil().heat && boil({ heat: 0.5 }).engine === 0 && boil().engine > 0, 'breathing room');
  const all = { skin: 1.5, deeper: 0.4, side: 0.75, most: 0.75, again: 2, miss: 0.5, oil: true, heat: 0.5, floor: 0.75, anger: 1, play: 0.5, seal: true, fade: 0.5, keel: 0.5, rim: 0.35, bottle: true, tape: true, mend: true, wind: 2, gold: 1 },
    s = run({}, { steer: 1, side: 1 }, 5).h,
    k = run({}, { steer: 1, side: 1 }, 5, all).h;
  delete s.kin;
  delete k.kin;
  ok(JSON.stringify(s) === JSON.stringify(k), 'a sound car drives the same with every seam filled');
}
// ---- on-board gear (js/guard.js) and the repair kit
{
  const on = o => ({ guard: Object.fromEntries(Object.entries(o).map(([id, n]) => [id, { own: n, on: n }])) }),
    run = (hurt, n = {}, sec = 30, gear = null) => {
      const h = Object.assign(whole(), hurt, { gear });
      let hold = 0,
        spark = 0,
        burnt = 0;
      for (let i = 0; i < sec * 60; i++) {
        live(h, 1 / 60, { v: 45, steer: 0, brake: 0, load: 1, side: 0, ...n });
        ((hold += h.hold), (spark += h.spark), (burnt = Math.max(burnt, h.fire)));
        cool(h, 1 / 60, n.load ?? 1);
        settle(h);
      }
      return { h, hold, spark, burnt };
    },
    // each of its levels must be better than the one before, in what it says it is for
    better = (id, hurt, n, sec, what, low = true) => {
      const v = [0, 1, 2].map(k => what(run(hurt, n, sec, gear(k ? on({ [id]: k }) : {}))));
      ok(low ? v[0] > v[1] && v[1] > v[2] : v[0] < v[1] && v[1] < v[2], `${GUARDS[id].name}: ${v.map(x => +x.toFixed(3)).join(' > ')}`);
    };
  better('ducts', { brakes: 0.9 }, { brake: 1, load: 0 }, 1.2, r => r.h.fade);
  better('reserve', { cooler: 1 }, {}, 9, r => r.h.heat);
  better('reserve', { engine: 0.55 }, {}, 30, r => r.h.engine);
  better('ecu', { wires: 1, engine: 0.79 }, {}, 40, r => -r.spark);
  better('air', { fl: 0.5 }, {}, 30, r => r.h.fl);
  better('air', { fl: 0.9 }, {}, 1, r => r.h.lame);
  better('chassis', { steering: 1, fl: 0.9 }, { steer: 0.5 }, 5, r => Math.abs(r.h.slop));
  better('chassis', { damper: 0.9 }, {}, 20, r => -r.hold);
  better('feed', { tank: 0.9 }, { side: 1 }, 20, r => -r.spark);
  ok(settle(Object.assign(whole(), { gearbox: 0.9, gear: gear(on({ ecu: 2 })) })).lost === 0 && settle(Object.assign(whole(), { gearbox: 0.9 })).lost === 1, 'two computers keep the top gear');
  // a sound car: the same to the last bit with everything on board
  const all = gear(on(Object.fromEntries(GEAR_IDS.map(id => [id, 2])))),
    a = run({}, { steer: 1, side: 1 }, 5).h,
    b = run({}, { steer: 1, side: 1 }, 5, all).h;
  a.gear = b.gear = null;
  ok(JSON.stringify(a) === JSON.stringify(b), 'a sound car drives the same with all of it');
  ok(gear({}) === null, 'nothing on board: none');
  // the kit
  const h = Object.assign(whole(), { engine: 0.6, gearbox: 0.9, front: 1, gear: { kits: 2 } });
  ok(patchable(h) === 'gearbox', 'the worst working part first, never the bodywork: ' + patchable(h));
  patch(h);
  ok(patchable(h) === null, 'one at a time');
  let high = 1;
  for (let i = 0; i < KIT.time * 60 + 2; i++) {
    live(h, 1 / 60, { v: 20, steer: 0, brake: 0, load: 0, side: 0 });
    ok(h.gearbox <= high + 1e-9, 'it never gets worse meanwhile');
    high = h.gearbox;
  }
  ok(Math.abs(h.gearbox - KIT.to) < 1e-6 && h.engine >= 0.6 && h.kits === 1 && !h.patch, `${h.gearbox.toFixed(3)} left`);
  ok(patchable(h) === 'engine' && patch(h) && patchable(Object.assign(h, { patch: 0 })) === null, 'two kits, no third');
  ok(!patch(Object.assign(whole(), { engine: 0.3, gear: { kits: 1 } })), 'nothing bad enough: the kit stays');
  ok(!patch(Object.assign(whole(), { engine: 1, out: true, gear: { kits: 1 } })), 'a wreck cannot be patched');
}
console.log(bad ? `FAILED ${bad}` : 'harm: all right');
process.exit(bad ? 1 : 0);
