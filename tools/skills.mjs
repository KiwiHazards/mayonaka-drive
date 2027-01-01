// node tools/skills.mjs [SHOW=1]   Driver level and skills (js/skills.js), and every effect of js/perks.js where it is pure (exits with 1).
// The curve, the trees and what they add up to; saves: old, new and broken, read back after every action; nothing paid twice; the shops, the mechanic,
// rumours, bays, bounty and money with a perk and without. The rest of the effects are tried in the game: tools/page/skills.js.
import * as K from '../js/skills.js';
import { EFFECTS, sum } from '../js/perks.js';
import { perksOf } from '../js/rise.js';
import { reads } from '../js/readable.js';
import { Career, EVENTS, CAR_STATS } from '../js/career.js';
import * as barn from '../js/finds.js';
import * as wanted from '../js/wanted.js';
import * as repairs from '../js/mechanic.js';
import { createCrew, BAYS, LANE } from '../js/bays.js';
import * as H from '../js/harm.js';
import { effects, NODES as SEAMS } from '../js/kintsugi.js';
import { SlideBoost } from '../js/slideboost.js';
import { Body } from '../js/drive.js';

let n = 0,
  bad = 0;
const ok = (v, t) => (n++, v || (bad++, console.log('FAIL', t)));
const near = (a, b, t, e = 1e-9) => ok(Math.abs(a - b) <= e, `${t}: ${a} for ${b}`);
const clone = o => JSON.parse(JSON.stringify(o));
const show = process.env.SHOW;
let r = 11;
const chance = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646;
const fresh = o => {
  const c = new Career(o);
  if (!c.state.current) c.pickStarter('momo');
  return c;
};

// ---------------------------------------------------------------- levels
for (let lv = 1; lv < K.TOP; lv++) {
  ok(K.from(lv + 1) - K.from(lv) >= (lv > 1 ? K.from(lv) - K.from(lv - 1) : 0), `level ${lv} takes no less than the one before`);
  ok(K.levelOf(K.from(lv + 1)) === lv + 1 && K.levelOf(K.from(lv + 1) - 1) === lv, 'levels begin where they say');
  ok(K.gain(lv + 1) >= 1, 'each level brings a point');
}
console.log(`driver points for level 2: ${K.from(2)}, 5: ${K.from(5)}, 10: ${K.from(10)}, 20: ${K.from(20)}, 30: ${K.from(30)}, 40: ${K.from(40)}`);
console.log(`skill points at level 1: ${K.points(1)}, 10: ${K.points(10)}, 20: ${K.points(20)}, 40: ${K.points(40)}; all the skills cost ${K.ALL}`);
ok(K.points(K.TOP) < K.ALL * 0.6, 'not all of it can be had');

// ---------------------------------------------------------------- trees
ok(K.TREES.length === 6 && K.NODES.length === 66, 'six trees of eleven');
ok(new Set(K.NODES.map(x => x.name)).size + 0 >= 65 && new Set(K.NODES.map(x => x.id)).size === 66, 'names and ids');
const total = K.sumOf(K.NODES.map(x => x.id));
for (const id in EFFECTS) {
  if (id === 'limp') {
    ok(!total.limp, 'a wreck that lives on is Kintsugi’s (js/kintsugi.js), no skill’s');
    continue;
  }
  ok(id in total, `some skill gives ${id}`);
  const most = Math.max(EFFECTS[id].max, -EFFECTS[id].min),
    part = Math.abs(total[id]) / most;
  ok(part <= (most === 1 && Math.abs(total[id]) === 1 ? 1 : 0.95), `${id}: all trees together leave room for the others, ${total[id]} of ${most}`);
  if (show) console.log(id.padEnd(9), String(total[id]).padStart(6), 'of', most);
}
for (const x of K.NODES)
  for (const k in x.give) ok(k in EFFECTS && Math.sign(x.give[k]) === (EFFECTS[k].min < 0 ? -1 : 1), `${x.id} gives something good: ${k}`);

// ---------------------------------------------------------------- saves
const old = { cash: 1e6, done: {}, cars: { momo: { parts: {} } }, current: 'momo', stats: { km: 0 } };
ok(!fresh(clone(old)).state.rise, 'a new save has nothing of it');
ok(K.level(fresh(clone(old)).state) === 1 && K.left(fresh(clone(old)).state) === 1, 'level 1 with one point to begin with');
const levels = {};
for (const [name, share, km] of [
  ['a chapter in', 0.1, 120],
  ['half way', 0.45, 700],
  ['through the story', 0.8, 2000],
  ['everything', 1, 5000],
]) {
  const s = clone(old);
  EVENTS.slice(0, Math.floor(EVENTS.length * share)).forEach((e, i) => (s.done[e.id] = { medal: ['gold', 'silver', 'bronze'][i % 3], best: 1 }));
  s.stats = { km, escapes: Math.floor(km / 80) };
  const c = fresh(s);
  levels[name] = K.level(c.state);
  ok(!c.state.rise && reads(c.toJSON()), 'looking at the level writes nothing');
}
console.log('saves from before:', Object.entries(levels).map(([k, v]) => `${k} level ${v}`).join(', '));
ok(levels.everything >= 30 && levels['a chapter in'] >= 4 && levels['a chapter in'] < 16, 'a save from before feels right');
for (const raw of [null, 0, 'x', [], {}, { xp: 'a' }, { xp: -5, got: 3 }, { xp: NaN }, { xp: 1e99, got: [null, {}, 'nope', '__proto__'] }, { xp: 0, got: K.NODES.map(x => x.id) }, { xp: Infinity, got: ['impact-a5'] }, { got: ['impact', 'impact', 'drift'] }]) {
  const s = K.clean(raw);
  ok(s === null || (Number.isInteger(s.xp) && K.spent(s.got) <= K.points(K.levelOf(s.xp)) && s.got.every(id => !K.NODE[id].needs || s.got.includes(K.NODE[id].needs))), 'rubbish is made safe: ' + JSON.stringify(raw)?.slice(0, 40));
  ok(JSON.stringify(K.clean(s)) === JSON.stringify(s), 'and stays as it is');
}
for (let go = 0; go < 200; go++) {
  const c = fresh(clone(old)),
    s = c.state;
  let xp = 0;
  for (let i = 0; i < 60; i++) {
    const dice = chance();
    if (dice < 0.45) {
      const was = K.xpOf(s),
        e = K.earn(s, Math.floor(chance() * 4000), chance() < 0.3 ? 0.2 : 0);
      ok(K.xpOf(s) === was + e.n && e.now === K.level(s), 'points are written down once');
    } else if (dice < 0.95) {
      const id = K.NODES[Math.floor(chance() * K.NODES.length)].id,
        how = K.status(s, id),
        before = K.left(s),
        out = K.learn(s, id);
      ok(out.ok === (how === 'open'), `${id} ${how}: ${out.why}`);
      ok(K.left(s) === before - (out.ok ? K.NODE[id].cost : 0) && K.left(s) >= 0, 'paid once, never more than there is');
    } else {
      const sp = K.spent(K.got(s)),
        before = K.left(s);
      ok(K.forget(s) === sp && K.left(s) === before + sp && !K.perks(s), 'every point comes back');
    }
    // a rewind takes driver points, never so many that something learnt could not be there
    if (s.rise?.skills && chance() < 0.1) s.rise.skills.xp = Math.max(K.least(s.rise.skills.got), s.rise.skills.xp - 500);
    if (i % 6 === 0) {
      ok(reads(c.toJSON()), 'read back whole');
      ok(JSON.stringify(new Career(clone(c.toJSON())).state.rise?.skills) === JSON.stringify(K.clean(s.rise?.skills) || undefined), 'and the same');
    }
    xp++;
  }
}
{
  const c = fresh(clone(old)),
    s = c.state;
  s.rise = { skills: { xp: K.from(40), got: [] } };
  let k = 0;
  for (const x of K.NODES) if (K.learn(s, x.id).ok) k++;
  ok(K.left(s) < 3 && k < 66, 'level 40 is not enough for all');
  for (const [id, v] of Object.entries(perksOf(s))) ok(v >= EFFECTS[id].min && v <= EFFECTS[id].max, id + ' within its limits');
}
// what an event brings is not paid again: better medals bring the difference, the same one a little
near(K.worth('event', { out: { medal: 'bronze' } }) + K.worth('event', { out: { medal: 'gold' }, had: 'bronze' }), K.worth('event', { out: { medal: 'gold' } }), 'bronze, then gold');
ok(K.worth('event', { out: { medal: 'gold' }, had: 'gold' }) === 100 && K.worth('event', { out: { medal: 'bronze' }, had: 'gold' }) === 50, 'again');
ok(K.worth('trap', { stars: 2, cash: 0 }) === 0 && K.worth('zone', { out: { cash: 0 } }) === 0 && K.worth('nonsense') === 0, 'nothing for nothing');

// ---------------------------------------------------------------- how long it takes: an average player, by the hour
{
  let xp = 0;
  const at = {};
  for (let h = 1; h <= 30; h++) {
    const events = h < 14 ? 7 : h < 22 ? 3 : 1; // new ones; the rest of the hour free roam
    xp += events * 330 + 3 * 80 + 30 * 45 + 7 * 105 + 90 * 8 + 2 * 230 + 1.5 * 180 + 2 * 80;
    for (const lv of [5, 10, 20, 30, 40]) if (!at[lv] && xp >= K.from(lv)) at[lv] = h - (xp - K.from(lv)) / (xp / h);
  }
  console.log('an average player, by a sum on paper: ' + Object.entries(at).map(([l, h]) => `level ${l} after ${h.toFixed(1)} h`).join(', '));
  ok(at[40] > 13 && at[40] < 26, 'the last level within a keen player’s time');
}

// ---------------------------------------------------------------- effects without a road, on and off
const withPerk = (c, id, v) => ((c.perk = k => (k === id ? v : 0)), c);
{
  const s = clone(old);
  s.cars.raiden = { parts: { engine: 2 }, harm: Array(14).fill(40) };
  s.cars.kagero = { parts: { turbo: 1 } };
  const plain = fresh(clone(s)),
    a = plain.bill('raiden'),
    b = withPerk(fresh(clone(s)), 'repair', -0.35).bill('raiden');
  ok(JSON.stringify(a) === JSON.stringify(repairs.bill(plain.state.cars.raiden, CAR_STATS.raiden.price)), 'repair: 0 is the old bill');
  ok(Math.abs(repairs.total(b) / repairs.total(a) - 0.65) < 0.02 && repairs.total(a) > repairs.total(b), `repair: ${repairs.total(a)} to ${repairs.total(b)}`);
  const p0 = plain.salePrice('kagero'),
    p1 = withPerk(fresh(clone(s)), 'resale', 0.15).salePrice('kagero');
  ok(p1 > p0 && Math.abs(p1 / p0 - 1.15) < 0.01, `resale: ${p0} to ${p1}`);
  for (const id of Object.keys(CAR_STATS)) {
    if (!CAR_STATS[id].price) continue;
    const c = withPerk(fresh({ ...clone(old), cash: 9e9 }), 'resale', 0.15);
    c.state.done = Object.fromEntries(EVENTS.map(e => [e.id, { medal: 'gold', best: 1 }]));
    const was = c.state.cash;
    if (!c.buyCar(id).ok) continue;
    for (const part of ['engine', 'turbo', 'tyres']) c.buyPart?.(id, part);
    c.state.current = 'momo';
    ok(c.salePrice(id) < was - c.state.cash, `${id}: bought and sold never pays`);
  }
}
{
  const go = v => {
    const c = createCrew(),
      h = H.whole();
    h.engine = 0.8;
    h.frame = 0.5;
    h.brakes = 0.3;
    const at = { road: BAYS[0].road, s: BAYS[0].s, lat: BAYS[0].side * LANE, speed: 5, chase: true, more: v };
    for (let i = 0; i < 120; i++) c.step(1 / 60, at, h);
    return h;
  };
  ok(go(0).engine === 0 && go(0).frame === 0.5 && go(undefined).frame === 0.5, 'bay: 0 mends the worst part alone');
  near(go(0.4).frame, 0.3, 'bay: 40% of the next one too');
}
{
  const s = { finds: { at: {}, km: 0, visits: 0 }, stats: { km: 20 } },
    a = barn.due(clone(s), 0, 0),
    b = barn.due(clone(s), 0, 0, 0.35);
  ok(!a && b, 'rumour: the first after 25 km, with the perk before 20');
  const t = { finds: { at: { [b.id]: 0 }, km: 100, visits: 1 }, stats: { km: 122 } };
  ok(!barn.due(clone(t), 20, 3) && barn.due(clone(t), 20, 3, 0.35), 'rumour: the next sooner too');
}
{
  const rep = { t: 200, heat: 3, out: 2, blocks: 1, spikes: 0 },
    a = wanted.bank({}, rep, 24000, 3).b;
  ok(a === wanted.bountyOf(rep), 'bounty: 0 is what it was');
  ok(Math.abs(wanted.bank({}, rep, 24000, 3, 0.4).b - a * 1.4) <= 1000, 'bounty: 40% more');
}
{
  const a = fresh(clone(old)),
    b = fresh(clone(old)),
    x = a.bankSkill(8000);
  b.road = k => ({ cash: 0.15, fans: 0.1 })[k] || 0;
  const y = b.bankSkill(8000);
  ok(Math.abs(y.cash - x.cash * 1.15) <= 100 && y.fans === Math.round(x.fans * 1.1), `cash and fans of a chain: ${x.cash}, ${x.fans} to ${y.cash}, ${y.fans}`);
  a.road = () => 0;
  const z = a.bankSkill(8000);
  ok(z.cash === x.cash && z.fans === x.fans, 'cash and fans: 0 is what it was');
  const d = [a.dare(1, 0), b.dare(1, 0)];
  ok(d[1].cash > d[0].cash && d[1].fans > d[0].fans, 'and of a dare');
  ok(a.payPct('battle') === 100 && b.payPct('battle') === 100 && b.payPct({ id: 'race1' }) === 100, 'an event and a battle pay as before');
}
{
  const h = H.whole();
  h.engine = 0.5;
  h.left = 0.04;
  H.heal(h, 0.1);
  near(h.engine, 0.4, 'mend: a tenth of a part');
  ok(h.left === 0 && !H.heal(H.whole(), 0.1), 'mend: never below whole, nothing for a whole car');
  h.engine = 1;
  h.out = true;
  H.revive(h);
  ok(!h.out && H.health(h) > 0.2, 'limp: a wreck runs again');
}
// less from a blow, on top of every seam of Kintsugi: each keeps its share, and nothing heals by being hit
{
  const blow = (seams, hurt) => {
    const h = H.whole();
    if (seams) h.kin = effects({ kintsugi: { got: SEAMS.map(s => s.id), from: {}, road: 99 } });
    H.bruise(h, 9, 1, 0.2, 'last', 1 + hurt);
    return 1 - H.health(h);
  };
  const [a, b, c, d] = [blow(false, 0), blow(false, -0.5), blow(true, 0), blow(true, -0.5)];
  ok(b < a && c <= a && d < c && d > 0, `hurt beside Kintsugi: ${[a, b, c, d].map(x => x.toFixed(3)).join(', ')}`);
  if (show) console.log('a hard blow: plain, with half of it, with every seam, with both:', [a, b, c, d].map(x => x.toFixed(3)).join(', '));
}
// a push out of a slide: the same drive with 0, more speed with it, the option on or off
{
  const run = (exit, on, charge = 2) => {
    const b = new Body(fresh(clone(old)).spec('momo')),
      camp = { E: { P: {}, pop() {} }, mode: 'roam', battle: {}, police: { state: 'calm' }, perk: id => (id === 'exit' ? exit : 0) },
      z = new SlideBoost(camp);
    z.on = on;
    b.place(0, 0, 22);
    z.charge = charge;
    for (let i = 0; i < 150; i++) {
      b.step(1 / 60, { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 }, { curve: () => 0, half: 1e6, wet: 0, draft: 0 });
      z.step(1 / 60, { gas: 1, brake: 0, hand: 0 }, b);
    }
    return b.u;
  };
  ok(run(0, false) === run(0, false, 0), 'exit: 0 and the option off, nothing');
  ok(run(0.2, false) > run(0, false) + 1.5 && run(0.2, false) < run(0, false) + 6, `exit: ${((run(0.2, false) - run(0, false)) * 3.6).toFixed(1)} km/h for 20%`);
  ok(run(0.2, true) > run(0, true) + 1, 'exit: more on top of the option');
}
near(sum([{ hurt: -0.4 }, { hurt: -0.4 }]).hurt, -0.5, 'the limits hold');
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
