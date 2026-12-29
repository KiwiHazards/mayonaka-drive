// node tools/zones.mjs : speed and drift zones (js/zones.js). The data against the road network, the rules of a try on made-up
// drives, stars and pay once, saves old and broken. No browser, a few seconds, exits with 1.
import { ZONES, BY_ID, createJudge, gates, legs, length, roadOf, starsOf, total, settle, clean, PAY, BONUS } from '../js/zones.js';
import * as N from '../js/net.js';
import { Career, EVENTS, SHOPS, TRAPS } from '../js/career.js';
import { PLACES } from '../js/taxi.js';
import { FINDS } from '../js/finds.js';
import { HOT } from '../js/stash.js';
import { HOME } from '../js/legend.js';
import { reads } from '../js/readable.js';
let bad = 0,
  n = 0;
const ok = (v, t) => {
  n++;
  if (!v) (bad++, console.log('FAIL ' + t));
  return v;
};

// ---------- the data
ok(ZONES.length === 16 && new Set(ZONES.map(z => z.id)).size === 16 && new Set(ZONES.map(z => z.name)).size === 16, 'sixteen, each its own');
const count = (di, kind) => ZONES.filter(z => z.di === di && z.kind === kind).length;
for (const [di, s, d] of [
  [0, 1, 1],
  [1, 1, 1],
  [2, 1, 1],
  [3, 3, 3],
  [4, 1, 2],
  [5, 0, 1],
])
  ok(count(di, 'speed') === s && count(di, 'drift') === d, `district ${di}: ${count(di, 'speed')} speed, ${count(di, 'drift')} drift`);
ok(ZONES.filter(z => z.di === 4).every(z => z.s1 < z.s0), 'the pass is driven down');

const marks = [];
const mark = (road, s, what) => marks.push({ road, s, what });
const on = o => o.road || N.RING[o.di];
for (const e of EVENTS) (mark(on(e), e.s, e.id), e.to && mark(e.to.road, e.to.s, e.id + ' goal'));
for (const p of SHOPS) mark(on(p), p.s, p.id);
for (const t of TRAPS) mark(on(t), t.s, t.id);
for (const p of PLACES) mark(p.road, p.s, 'taxi ' + p.id);
for (const f of FINDS) mark(f.place.road, f.place.s, 'find ' + f.id);
for (const h of HOT) mark(h.place.road, h.place.s, 'part ' + h.id);
mark(HOME.road, HOME.s, 'the engine');

let least = 1e9;
for (const z of ZONES) {
  const L = legs(z),
    len = length(z);
  ok(z.kind === 'speed' ? len >= 400 && len <= 900 : len >= 250 && len <= 500, `${z.id}: ${len} m`);
  ok(z.stars.length === 3 && z.stars[0] < z.stars[1] && z.stars[1] < z.stars[2] && z.stars[0] > 0, z.id + ': stars in order');
  for (const l of L) {
    const R = N.ROAD[l.road];
    ok(R && R.di === z.di, `${z.id}: ${l.road} is in its district`);
    for (const s of [l.from, l.to]) ok(s >= R.from && s <= R.to, `${z.id}: ${l.road} ${s} is on the road`);
  }
  if (z.to) ok(!!N.ROAD[roadOf(z)].cross.find(c => c.road === z.to), z.id + ': the roads cross');
  for (const g of gates(z)) {
    const R = N.ROAD[g.road];
    // in the open: not in a tunnel, so not near a swap point either
    if (R.gated) ok(g.s >= N.SWAP * 2 && g.s <= R.mouth, `${z.id}: gate at ${g.s} is in the open`);
    for (const c of R.cross) ok(Math.abs(c.s - g.s) >= 15, `${z.id}: gate at ${g.s} by the junction at ${c.s}`);
    for (const m of marks)
      if (m.road === g.road) {
        least = Math.min(least, Math.abs(m.s - g.s));
        ok(Math.abs(m.s - g.s) >= 30, `${z.id}: gate ${g.s} is ${Math.abs(m.s - g.s)} m from ${m.what}`);
      }
    for (const X of N.RAMPS)
      ok(X.ring !== g.road || g.s < Math.min(X.z0, X.n) - 30 || g.s > Math.max(X.z0, X.n) + 30, `${z.id}: gate ${g.s} beside ${X.id}`);
    for (const o of ZONES)
      for (const h of gates(o))
        if (h.z !== z && h.road === g.road) ok(Math.abs(h.s - g.s) >= 30, `${z.id} ${g.s} and ${o.id} ${h.s}: gates too close`);
  }
}

// ---------- the rules, on made-up drives
const judge = createJudge();
/** A car along a zone at v m/s. o: lat, psi offset, from (run-up), stop (metres along), back (drive it the wrong way), points per second,
 *  allowed(t, at), after(car, at) */
function drive(z, o = {}) {
  const J = createJudge(),
    L = legs(z),
    len = length(z),
    v = o.v ?? 40,
    dt = 1 / 60,
    out = [];
  let at = -(o.from ?? 30),
    t = 0,
    end = o.stop ?? len + 20;
  const car = {};
  for (; t < 400 && at < end; t += dt) {
    at += v * dt;
    const k = L.length > 1 && at > L[0].len ? 1 : 0,
      l = L[k],
      u = k ? at - L[0].len : at;
    car.road = l.road;
    car.s = o.back ? l.to - l.d * u : l.from + l.d * u;
    const d = o.back ? -l.d : l.d;
    car.lat = o.lat ?? -2.1 * d;
    car.psi = (d > 0 ? 0 : Math.PI) + (o.psi || 0);
    car.u = o.u ?? v;
    car.v = v;
    car.half = 7.75;
    car.push = !!o.push;
    o.after?.(car, at, t);
    J.slid((o.pps ?? 200) * dt);
    const r = J.step(dt, car, o.allowed ? o.allowed(t, at) : true);
    if (r) out.push(r);
  }
  return { out, J, end: out.find(e => e.type === 'end') };
}
for (const z of ZONES) {
  const len = length(z),
    r = drive(z);
  if (!ok(r.end, z.id + ': driven through')) continue;
  const want = z.kind === 'speed' ? 144 : 200 * (len / 40);
  ok(Math.abs(r.end.value - want) <= want * 0.01 + 1, `${z.id}: ${r.end.value}, about ${Math.round(want)}`);
  if (!z.to) ok(!drive(z, { back: true }).out.length, z.id + ': the wrong way starts nothing');
  ok(!drive(z, { allowed: () => false }).out.length, z.id + ': nothing when not allowed');
  ok(!drive(z, { allowed: (t, at) => at < len / 2 || at > len / 2 + 5 }).end, z.id + ': dropped when something else starts');
  ok(!drive(z, { allowed: (t, at) => at > 40 }).out.length, z.id + ': not from the middle');
  ok(!drive(z, { after: (c, at) => at > len / 2 && (c.s += 60 * legs(z)[0].d) }).end, z.id + ': moved by hand');
  ok(!drive(z, { after: (c, at) => at > len / 2 && (c.road = 'x') }).end, z.id + ': left the road');
  ok(!drive(z, { u: -5 }).out.length, z.id + ': not in reverse');
  ok(!drive(z, { lat: 12 }).out.length, z.id + ': not past the side of the road');
  ok(!drive(z, { v: 3.5 }).end, z.id + ': too slow is no try');
  // there, back the way it came, and on again
  ok(!drive(z, { after: (c, at, t) => at > 100 && (c.s -= Math.min(30, (at - 100) * 2) * legs(z)[0].d * (at < 130 ? 1 : 0)), stop: 125 }).end, z.id);
  // circling in one place earns next to nothing
  const d = legs(z)[0].d,
    spin = createJudge();
  const c = { road: roadOf(z), s: z.s0 - d, lat: -2.1 * d, psi: d > 0 ? 0 : Math.PI, u: 10, v: 10, half: 7.75 };
  spin.step(1 / 60, c, true);
  c.s = z.s0 + d;
  spin.step(1 / 60, c, true);
  for (let i = 0; i < 600; i++) {
    c.s = z.s0 + d * (6 + 5 * Math.sin(i / 20));
    spin.slid(5);
    spin.step(1 / 60, c, true);
  }
  ok(spin.run && spin.value <= 11 * 24, `${z.id}: circling gives ${spin.run && spin.value}`);
}
ok(drive(BY_ID['zs-bay'], { push: true }).end.boosted, 'a push of Slide boost is noticed');
ok(drive(BY_ID['zs-bay'], { v: 80 }).end.value === 288, 'twice the speed, twice the figure');
ok(!drive(BY_ID['zd-corner'], { after: (c, at) => at > 100 && at < 140 && (c.road = 'kuramae') }).end, 'corner: the wrong road');
ok(judge.step(0.016, { road: 'bay', s: 0 }, false) === null, 'nothing to drop');

// ---------- stars, pay, saves
const fresh = () => new Career(null);
const c = fresh(),
  z = BY_ID['zs-bay'],
  cash = c.state.cash;
ok(!('zones' in c.state), 'no key until there is something');
ok(!('zones' in JSON.parse(JSON.stringify(c.state))), 'nor in the save');
let r = c.zone(z.id, z.stars[0] - 1);
ok(r.stars === 0 && r.cash === 0 && r.record && c.state.zones[z.id] === z.stars[0] - 1, 'a best without a star');
r = c.zone(z.id, z.stars[1]);
ok(r.stars === 2 && r.cash === PAY[0] + PAY[1] && c.state.cash === cash + r.cash, 'two stars at once');
r = c.zone(z.id, z.stars[1]);
ok(!r.record && !r.cash && c.state.cash === cash + PAY[0] + PAY[1], 'nothing twice');
r = c.zone(z.id, 10);
ok(!r.record && c.state.zones[z.id] === z.stars[1], 'a best is never lowered');
r = c.zone(z.id, z.stars[2] + 5);
ok(r.cash === PAY[2] && c.zone(z.id, z.stars[2] + 50).cash === 0, 'the third once');
ok(c.zone('nothing', 500) === null, 'unknown');
const all = fresh(),
  start = all.state.cash;
let got = 0,
  bonus = 0;
for (const q of ZONES) for (const s of q.stars) ((r = all.zone(q.id, s)), (got += r.cash), (bonus += r.bonus));
ok(total(all.state.zones) === 48 && got === 16 * (PAY[0] + PAY[1] + PAY[2]), 'all stars paid once');
ok(bonus === BONUS.reduce((a, b) => a + b[1], 0) && all.state.cash === start + got + bonus, 'each bonus once: ' + bonus);
for (const q of ZONES) ok(all.zone(q.id, 1e9).bonus === 0, 'no bonus again');

for (const x of [undefined, null, 5, 'x', [], [1, 2], {}, { nothing: 3 }, { 'zs-bay': 'a' }, { 'zs-bay': -4 }, { 'zs-bay': null }])
  ok(clean(x) === null, 'clean ' + JSON.stringify(x));
ok(JSON.stringify(clean({ 'zs-bay': 200.4, 'zd-moon': 1e30, bad: 1 })) === '{"zs-bay":200,"zd-moon":9999999}', 'clean keeps the good');
const saved = JSON.stringify(all.state),
  back = new Career(saved);
ok(JSON.stringify(back.state.zones) === JSON.stringify(all.state.zones) && back.state.cash === all.state.cash, 'save and load');
ok(reads(JSON.parse(saved)), 'sync can read it');
const old = fresh();
old.pickStarter('tsubame');
const before = JSON.stringify(old.state);
ok(JSON.stringify(new Career(before).state) === before, 'a save from before is as it was');
const broken = new Career(JSON.stringify({ ...JSON.parse(before), zones: { 'zs-bay': {} } }));
ok(!('zones' in broken.state) && broken.state.cash === old.state.cash, 'broken zones cost nothing');

console.log(`${ZONES.length} zones; nearest marker to a gate ${least} m; ${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
