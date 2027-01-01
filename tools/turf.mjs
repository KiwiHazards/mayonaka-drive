// node tools/turf.mjs [RUNS=300] [SEED=1] : take over Tokyo in Node (exits with 1). The areas, their neighbours and what lies in them; every
// race's data and length; random careers of deeds, races, nights, raids and reloads: a hold only falls by what you did, everything is paid once,
// an area is never lost, two or three can always be chosen from, the save reads back whole; old, new and broken saves; a rewind takes back
// what a deed gave; rent stops at its cap; the boards 30 m clear of everything else at a kerb.
import { Career, EVENTS, RIVALS, SHOPS, TRAPS } from '../js/career.js';
import * as T from '../js/turf.js';
import { reads } from '../js/readable.js';
import { EFFECTS } from '../js/perks.js';
import { cleanRise, perksOf, paintsOf } from '../js/rise.js';
import { ROAD, RING, RAMPS, courseOpen, route } from '../js/net.js';
import { courseTrack } from '../js/cityrace.js';
import { duelRoad } from '../js/passdrive.js';
import { homeRoad } from '../js/places.js';
import { runRoute } from '../js/runs.js';

const arg = k => +(process.argv.find(a => a.startsWith(k + '=')) || '').split('=')[1],
  RUNS = arg('RUNS') || 300;
let seed = arg('SEED') || 1,
  bad = 0,
  good = 0;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
  pick = a => a[Math.floor(rnd() * a.length)],
  ok = (v, t, quiet) => {
    v ? good++ : bad++;
    if (!v || !quiet) console.log(v ? 'ok ' : 'BAD', t);
  };
let day = 0;
T.time.now = () => new Date(2027, 0, 1 + day, 21);
const MED = ['bronze', 'silver', 'gold'];

// ---------- the areas ----------
ok(T.IDS.length === 12, 'twelve areas');
for (const id of T.IDS) {
  const A = T.AREAS[id],
    P = T.placesOf(id);
  ok(A.near.every(n => T.AREAS[n]?.near.includes(id)), id + ': its neighbours know it', true);
  ok(P.events.length + P.zones.length + P.traps.length >= 8, `${id}: ${P.events.length} events, ${P.zones.length} zones, ${P.traps.length} traps`);
  ok(Object.keys(A.gift).every(k => EFFECTS[k] && Math.sign(A.gift[k]) === (EFFECTS[k].min < 0 ? -1 : 1)), id + ': an effect there is', true);
  ok(T.DEEDS[A.soft] && T.DEEDS[A.hard] && A.soft !== A.hard, id + ': soft and hard', true);
  for (const k of ['about', 'hi', 'low', 'low2', 'call', 'eve', 'beat', 'raid']) ok(A.crew[k]?.length > 10 && A.crew[k].length < 135 && !/—|–/.test(A.crew[k]), `${id}: says ${k}`, true);
  for (const k of ['hi', 'low', 'low2', 'call', 'raid']) ok(A.crew[k].length <= 84, `${id}: ${k} fits on the road (${A.crew[k].length})`, true);
  // everything the crew is soft on can be done there
  const can = { zone: P.zones.length, trap: P.traps.length, event: P.events.length }[A.soft] ?? 1;
  ok(can > 0, `${id}: soft on something it has`, true);
  ok(!(['escape', 'takedown', 'battle', 'taxi'].includes(A.soft) && ['pass', 'hills', 'coast', 'shibuya', 'asakusa'].includes(id)), `${id}: no police or battles out there`, true);
}
ok(EVENTS.reduce((n, e) => n + (T.IDS.includes(T.areaAt(e.di, e.road, e.s)) ? 1 : 0), 0) === EVENTS.length, 'every event lies in an area');
for (const r of Object.values(ROAD)) for (let s = 0; s < r.len; s += 60) if (!T.AREAS[T.areaAt(r.di, r.id, s)]) ok(false, `${r.id} ${s}: no area`);
ok(new Set(T.IDS.map(id => T.AREAS[id].crew.color)).size === 12, 'twelve colours');
ok(T.IDS.every(id => T.AREAS[id].boss.foes.every(f => RIVALS[f])) && new Set(T.IDS.flatMap(id => T.AREAS[id].boss.foes)).size === 13, 'thirteen bosses, each once');

// ---------- the races ----------
{
  const s = new Career().state;
  for (const id of [...T.IDS, 'final'])
    for (const w of id === 'final' ? ['boss'] : [0, 1, 2, 'boss', 'raid']) {
      if (w === 'raid') Object.assign(T.open(s), { o: { [id]: { g: 100, w: 0 } }, r: { a: id, by: T.AREAS[id].near[0], left: 3 } });
      const r = T.raceOf(s, id, w),
        L = typeof r.like === 'string' ? EVENTS.find(e => e.id === r.like) : r.like,
        name = `${id} ${w}`;
      ok(L && r.rivals.every(x => RIVALS[x]) && r.skill > 0.78 && r.skill < 0.95, name + ': can be made', true);
      if (L.city) ok(Math.abs((courseTrack({ ...L }).finish - courseTrack({ ...L }).start) / L.dist - 1) < 0.03, `${name}: ${Math.round(courseTrack(L).finish - courseTrack(L).start)} m, said ${L.dist}`);
      else if (r.type === 'time' && L.course) {
        const m = runRoute({ ...L }).len;
        ok(courseOpen(L).size > 2 && Math.abs(m / L.dist - 1) < 0.03, `${name}: ${Math.round(m)} m, said ${L.dist}`);
      } else if (L.road && L.di !== 3) {
        ok(Math.sign(L.to.s - L.s) === (L.dir || 1) && Math.abs(Math.abs(L.to.s - L.s) - L.dist) < 2, name + ': drives towards its line', true);
        ok(r.type !== 'duel' || !!duelRoad(L.di), name + ': a road rivals drive on', true);
        ok(r.type !== 'race', name + ': no field out there', true);
      }
      if (r.type === 'drift') ok(L.target.length === 3, name + ': points to reach', true);
      const p = T.prize({ ...s, rise: undefined }, id, w === 'raid' ? 'boss' : w);
      ok(p.cash > 0, name + ' pays', true);
    }
}

// ---------- one that is new, one that has everything ----------
const save = c => {
  const j = c.toJSON();
  if (!reads(j)) ok(false, 'the save reads back whole');
  return new Career(JSON.parse(JSON.stringify(j)));
};
{
  const c = new Career();
  c.pickStarter('momo');
  ok(!('rise' in c.toJSON()) || !c.toJSON().rise?.turf, 'nothing in a new save');
  ok(T.inReach(c.state, 1).list.join() === 'roppongi,jimbocho,bay', 'three to begin with');
  T.look(c.state);
  T.perks(c.state);
  ok(!c.state.rise, 'looking writes nothing');
  ok(T.clean(null) === null && T.clean([]) === null && T.clean(5) === null && cleanRise({ turf: 'x' }, {}) === null, 'nothing out of nothing');
  // a player who has done it all
  const o = new Career();
  o.pickStarter('momo');
  for (const e of EVENTS) if (!e.only) o.state.done[e.id] = { medal: 'gold', best: 100 };
  const v = T.look(o.state);
  ok(T.IDS.every(id => v.a[id].h >= T.FROM_OLD && v.a[id].h < 60), 'an old save: ' + T.IDS.map(id => v.a[id].h).join(' '));
  ok(T.inReach(o.state, 5).list.length === 3, 'and three to choose from');
  ok(T.settle(o.state, { a: 'bay', w: 1 }, true, 5).line === 'call' && T.ready(o.state, 'bay', 5) === 'yes', 'one race there and the boss calls');
}
// ---------- a first event counts once ----------
{
  const c = new Career();
  c.state.done.hello = { medal: 'gold', best: 1 };
  const e = EVENTS.find(x => x.id === 'hello'),
    r = T.hit(c.state, 'roppongi', 'event', { e, out: { medal: 'gold' }, had: undefined }, 1);
  ok(r.from === 100 && r.by === 14, 'the first gold of all takes 14, once');
  const again = [];
  for (let i = 0; i < 5; i++) again.push(T.hit(c.state, 'roppongi', 'event', { e, out: { medal: 'gold' }, had: 'gold' }, 1).by);
  ok(again.map(n => Math.round(n * 10) / 10).join() === '3,2,1,0.5,0.5', 'the same medal again: ' + again.map(n => Math.round(n * 10) / 10).join(', '));
  ok(T.hit(c.state, 'roppongi', 'battle', { won: true }, 1).by === 16, 'where they are soft it counts twice');
  ok(T.hit(c.state, 'roppongi', 'taxi', { good: 1 }, 1).by === 1.5, 'and half where they shrug');
  ok(!T.hit(c.state, 'roppongi', 'event', { e, out: {}, had: 'gold' }, 1) && !T.hit(c.state, 'roppongi', 'battle', { won: false }, 1), 'nothing for nothing');
  const far = T.look(c.state).a.hills;
  for (let i = 0; i < 40; i++) T.hit(c.state, 'hills', 'chain', { points: 200000 }, 1);
  ok(far.h === T.CLOSED && !far.s, 'where you are not wanted yet it stops at ' + T.CLOSED);
}
// ---------- rewind ----------
{
  const c = new Career(),
    log = [];
  Object.assign(T.open(c.state).a.shinjuku, { h: 62, m: 1 });
  Object.assign(T.open(c.state).o, { roppongi: { g: 60, w: 1 } });
  delete T.open(c.state).a.roppongi;
  const was = JSON.stringify(c.state.rise.turf);
  T.hit(c.state, 'shinjuku', 'chain', { points: 30000 }, 2, log);
  T.hit(c.state, 'shinjuku', 'chain', { points: 200000 }, 2, log);
  T.hit(c.state, 'roppongi', 'dare', { level: 2, row: 1 }, 2, log);
  ok(log.length === 3 && T.look(c.state).a.shinjuku.s === 1, 'three deeds noted, and they said something: ' + JSON.stringify(log));
  while (log.length) T.undo(c.state, log.pop());
  ok(JSON.stringify(c.state.rise.turf) === was, 'all of it taken back');
}

// ---------- whole careers at random ----------
{
  const was = bad;
  let least = 9,
    most = 0,
    raids = 0,
    lost = 0,
    taken = 0,
    finals = 0,
    nightsTo = [];
  for (let n = 0; n < RUNS; n++) {
    let c = new Career();
    c.pickStarter('momo');
    day = 0;
    let ch = 1,
      paid = {},
      crew = [];
    const race = (id, w, win) => {
      const before = c.state.cash,
        had = T.owned(c.state).length,
        o = T.settle(c.state, { a: id, w }, win, ch),
        k = `${id} ${w}`;
      const got = c.state.cash - before;
      if (got !== o.cash) ok(false, 'cash agrees: ' + k);
      if (!win && got) ok(false, 'a lost race pays');
      if (got && w !== 'raid') {
        if (paid[k]) ok(false, 'paid twice: ' + k);
        paid[k] = 1;
      }
      // the same result handed in again
      const b2 = c.state.cash,
        two = T.settle(c.state, { a: id, w }, win, ch);
      if (c.state.cash !== b2 || (win && !two.stale)) ok(false, 'handed in twice: ' + k);
      if (T.owned(c.state).length < had) ok(false, 'an area lost');
      return o;
    };
    for (let i = 0; i < 700 && !T.look(c.state).f; i++) {
      if (i % 60 === 59 && ch < 5) ch++;
      if (ch === 5) c.state.done.final = { medal: 'gold', best: 1 };
      const t = T.look(c.state),
        { list, mine, left } = T.inReach(c.state, ch);
      if (left.length > 1) ((least = Math.min(least, list.length)), (most = Math.max(most, list.length)));
      if (left.length && !list.length) ok(false, 'nothing to choose');
      if (mine.length + left.length !== 12) ok(false, 'twelve in all');
      const id = pick([...list, ...T.IDS, ...mine]),
        x = rnd(),
        was = JSON.parse(JSON.stringify(t));
      if (x < 0.55) {
        const kind = pick(Object.keys(T.DEEDS)),
          e = pick(EVENTS);
        const r = T.hit(c.state, id, kind, { e, out: { medal: pick(MED), stars: 2, record: true }, had: c.state.done[e.id]?.medal, stars: 3, points: rnd() * 60000, won: rnd() < 0.7, level: 1, row: 2 }, ch);
        const q = T.look(c.state);
        for (const k of T.IDS) {
          if (k === id) continue;
          if (was.a[k] && q.a[k]?.h !== was.a[k].h) ok(false, 'a deed here changed ' + k);
        }
        if (r && !r.mine && !(r.h < r.from && r.h >= 0)) ok(false, 'a hold falls');
        if (r?.mine && !(r.h > r.from && r.h <= 100)) ok(false, 'a grip grows');
      } else if (x < 0.8) {
        for (const k of list) {
          const w = T.ready(c.state, k, ch) === 'yes' ? 'boss' : pick([0, 1, 2]);
          if (rnd() < 0.5) race(k, w, rnd() < 0.7);
        }
        if (T.look(c.state).r) race(T.look(c.state).r.a, 'raid', rnd() < 0.5);
        if (T.ready(c.state, 'final', ch) === 'yes') {
          const o = race('final', 'boss', rnd() < 0.5);
          if (o.won) (finals++, nightsTo.push(T.look(c.state).n));
        }
        // and one that is not on offer
        const k = pick(T.IDS);
        if (!list.includes(k) || T.ready(c.state, k, ch) !== 'yes') {
          const b = c.state.cash;
          if (!T.settle(c.state, { a: k, w: 'boss' }, true, ch).stale || c.state.cash !== b) ok(false, 'a boss who was not ready was beaten');
        }
      } else if (x < 0.95) {
        if (rnd() < 0.3) day += 1 + Math.floor(rnd() * 40);
        else c.state.stats.km += rnd() * 60;
        const nw = T.night(c.state);
        if (nw?.raid) raids++;
        if (nw?.lost) lost++;
        if (nw && T.night(c.state)) ok(false, 'two nights in one');
      } else {
        const b = c.state.cash,
          w = T.waiting(c.state),
          got = T.collect(c.state);
        if (got !== w || c.state.cash !== b + w || T.waiting(c.state) || T.collect(c.state)) ok(false, 'rent once');
      }
      const now = T.look(c.state);
      for (const k in now.o) if (now.o[k].g < T.LEAST || now.o[k].g > 100 || now.o[k].w > T.CAP) ok(false, 'grip and rent within bounds');
      if (rnd() < 0.15) {
        const flat = v => v && JSON.stringify(Object.entries(v).sort()),
          before = flat(c.state.rise?.turf);
        c = save(c);
        if (flat(c.state.rise?.turf) !== before) ok(false, 'loaded as it was: ' + before + ' ' + flat(c.state.rise?.turf));
      }
    }
    taken += T.owned(c.state).length;
    const P = perksOf(c.state);
    for (const k in P) if (P[k] < EFFECTS[k].min || P[k] > EFFECTS[k].max) ok(false, 'an effect past its limit');
    if (paintsOf(c.state).includes(16) !== !!T.look(c.state).f) ok(false, 'the paint and the last race');
  }
  ok(bad === was, `${RUNS} careers: ${taken / RUNS} areas each, ${finals} finished after ${Math.round(nightsTo.reduce((a, b) => a + b, 0) / (finals || 1))} nights, ${raids} raids, ${lost} nobody answered`);
  ok(least >= 2 && most <= 3, `always ${least} to ${most} to choose from`);
}
// ---------- being away ----------
{
  const c = new Career(),
    t = T.open(c.state);
  for (const id of ['bay', 'ginza', 'roppongi']) (delete t.a[id], (t.o[id] = { g: 100, w: 0 }));
  day = 0;
  t.day = T.today();
  t.next = 0;
  day = 400;
  const n = T.night(c.state);
  ok(n.n === 1 && !T.night(c.state) && T.waiting(c.state) <= 110000, 'a year away is one night: ' + T.waiting(c.state));
  for (let i = 0; i < 20; i++) (day++, T.night(c.state));
  ok(T.owned(c.state).length === 3 && T.owned(c.state).every(id => t.o[id].g >= T.LEAST), 'twenty nights with nobody answering: all three still yours, grips ' + T.owned(c.state).map(id => t.o[id].g).join(' '));
  ok(t.l > 0 && t.l < 7, `${t.l} raids in them`);
  const all = T.IDS.reduce((a, id) => a + { 1: 30, 2: 50, 3: 80, 4: 120 }[T.AREAS[id].ch], 0) * 1000;
  console.log('    all twelve bring', all, 'a night');
}
// ---------- broken saves ----------
{
  const junk = [null, undefined, NaN, Infinity, -5, 1e99, 'x', '', [], {}, [1], { a: 1 }, true, '2027-13-45', { roppongi: 5 }, { roppongi: { h: 'x', c: 99, g: -1, w: 9 } }, { a: 'nowhere', by: 'bay', left: 9 }, { a: 'bay', by: 'x' }];
  let threw = 0,
    odd = 0;
  for (let i = 0; i < 6000; i++) {
    const raw = {};
    for (const k of ['a', 'o', 'n', 'km', 'day', 'next', 'r', 'k', 'l', 'got', 'mark', 'f', 'z']) if (rnd() < 0.7) raw[k] = pick(junk);
    try {
      const v = T.clean(raw),
        w = T.clean(JSON.parse(JSON.stringify(v)));
      if (JSON.stringify(v) !== JSON.stringify(w) && !odd++) console.log(JSON.stringify(raw), JSON.stringify(v), JSON.stringify(w));
      const s = { rise: { turf: v }, done: {}, stats: { km: 5 }, cash: 0, fans: 0 };
      T.perks(s);
      T.night(s);
      T.share(s);
      T.waiting(s);
      if (v.f && T.IDS.some(id => !v.o[id]) && !odd++) console.log('won without all', JSON.stringify(v));
    } catch (e) {
      if (!threw++) console.log(e);
    }
  }
  ok(!threw && !odd, '6000 broken saves: none throws, cleaned twice is cleaned once');
  ok(T.clean({ a: {}, o: { constructor: { g: 5 }, __proto__: {} } }) && !Object.keys(T.clean({ o: JSON.parse('{"__proto__":{"g":5},"constructor":{"g":5}}') }).o).length, 'no strange areas');
}
// ---------- the boards ----------
{
  const src = (await import('node:fs')).readFileSync(new URL('../js/turf-world.js', import.meta.url), 'utf8'),
    SPOTS = Object.fromEntries([...src.matchAll(/^ {2}(\w+): \{ di: (\d), road: '(\w+)', s: (\d+) \}/gm)].map(m => [m[1], { di: +m[2], road: m[3], s: +m[4] }]));
  const imp = p => import('../js/' + p + '.js'),
    [H, S, { FINDS }, taxi, { HOME }, { CATS }, { ZONES }, { BOXES }, { DOOR }, { BAYS }, F] = await Promise.all(
      ['hideouts', 'stash', 'finds', 'taxi', 'legend', 'cats', 'zones', 'wanted', 'garageroad', 'bays', 'fuel'].map(imp),
    ),
    at = o => ({ road: o.road || RING[o.di] || homeRoad(o.di), s: o.s, id: o.id });
  const all = [
    ...[...EVENTS, ...SHOPS, ...TRAPS].map(at),
    ...FINDS.map(f => ({ ...f.place, id: f.id })),
    ...S.HOT.map(f => ({ ...f.place, id: f.id })),
    ...taxi.PLACES,
    ...CATS,
    ...BOXES.map((b, i) => ({ ...b, id: 'police box ' + i })),
    { ...HOME, id: 'legend' },
    { ...DOOR, id: 'garage door' },
    { road: 'roppongi', s: 1585, id: 'school' },
    ...H.PLACES,
    ...H.THINGS,
    ...BAYS,
    ...F.STATIONS,
    ...ZONES.flatMap(z => [
      { road: z.road || RING[z.di], s: z.s0, id: z.id },
      { road: z.to || z.road || RING[z.di], s: z.s1, id: z.id + ' end' },
    ]),
  ].filter(o => o.s != null);
  ok(Object.keys(SPOTS).length === 7, 'seven boards');
  for (const id in SPOTS) {
    const q = SPOTS[id],
      near = all.filter(o => o.road === q.road).sort((a, b) => Math.abs(a.s - q.s) - Math.abs(b.s - q.s))[0],
      cross = Math.min(Infinity, ...ROAD[q.road].cross.map(c => Math.abs(c.s - q.s)));
    ok(Math.abs(near.s - q.s) >= 30 && cross > 30 && T.areaAt(q.di, q.road, q.s) === id, `${id}: ${near.id} ${Math.abs(near.s - q.s)} m off`);
    ok(!RAMPS.some(X => X.ring === q.road && q.s > Math.min(X.z0, X.n) - 10 && q.s < Math.max(X.z0, X.n) + 10), id + ': no slip road there', true);
  }
}
console.log(bad ? `${bad} BAD of ${bad + good}` : `all ${good} fine`);
process.exit(bad ? 1 : 0);
