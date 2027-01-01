// node tools/crew.mjs [N=400] [SEED=1] [SHOW=1]
// Your crew (js/crew.js) without a browser: old, new, random and broken saves, seats, loyalty, stories paid once, what they give, the places of their
// favours 30 m clear of the city's other markers, every line there and short enough. SHOW=1 prints the people. Exits with 1.
import { Career, RIVALS, TRAPS, SHOPS, EVENTS } from '../js/career.js';
import * as C from '../js/crew.js';
import { LINES } from '../js/crew-lines.js';
import { EFFECTS as PERKS } from '../js/perks.js';
import { reads } from '../js/readable.js';
import { ROAD } from '../js/net.js';
import { CATS } from '../js/cats.js';
import { STATIONS } from '../js/fuel.js';

const arg = (k, d) => +(process.argv.find(a => a.startsWith(k + '='))?.split('=')[1] ?? d),
  N = arg('N', 400);
let seed = arg('SEED', 1),
  bad = 0,
  checks = 0;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
  pick = l => l[(rnd() * l.length) | 0],
  ok = (c, t) => (checks++, c || (bad++, console.log('BAD  ' + t)));
const fresh = o => {
  const k = new Career(null);
  k.pickStarter('tsubame');
  Object.assign(k.state, o);
  return k;
};
const back = k => new Career(JSON.parse(JSON.stringify(k.state)));
const full = () => fresh({ fans: 90000, rec: Object.fromEntries(C.IDS.map(id => [id, [1, 0]])) });

// the people
const moves = {};
ok(C.IDS.length >= 20, 'about twenty people');
for (const id of C.IDS) {
  const p = C.PEOPLE[id],
    L = LINES[id];
  ok(RIVALS[id], id + ' is a rival');
  ok(C.MOVES[p.move], id + ' has a move');
  moves[p.move] = (moves[p.move] || 0) + 1;
  ok(Object.keys(p.perks).length >= 1 && Object.keys(p.perks).length <= 2, id + ' gives one or two things');
  for (const [k, v] of Object.entries(p.perks)) ok(PERKS[k] && v, `${id}: ${k} is a perk`);
  ok(RIVALS[p.race.who] && p.race.who !== id, id + ' races somebody else');
  ok(L && L.call.length === 2 && L.bye.length === 2 && L.last.length === 3, id + ' has all lines');
  for (const t of [L.join, L.seat, L.ask, L.did, L.race, L.won, L.lost, ...L.call, ...L.bye, ...L.last]) ok(typeof t === 'string' && t.length > 8 && t.length < 190 && !/[—–]/.test(t), `${id}: "${t}"`);
  for (const t of [...L.call, ...L.bye, L.did]) ok(t.length <= 110, `${id}: too long for the road (${t.length}): "${t}"`);
  ok(C.askText(id).length < 70, id + ' ask');
}
const texts = Object.values(LINES).flatMap(L => Object.values(L).flat());
ok(new Set(texts).size === texts.length, 'no line twice');
ok(Object.keys(C.MOVES).every(m => moves[m] >= 3), 'three people for every move');

// places of favours: 30 m from what stands there
const things = [...TRAPS, ...SHOPS, ...CATS, ...STATIONS, ...EVENTS.filter(e => e.s !== undefined)].map(o => ({ road: o.road || o.place?.road, di: o.di, s: o.s ?? o.at ?? o.place?.s, name: o.id || o.name }));
for (const id of C.IDS) {
  const a = C.PEOPLE[id].ask;
  if (a.k !== 'go') continue;
  const R = ROAD[a.at.road];
  ok(R && a.at.s > 40 && a.at.s < R.len - 40, `${id}: the place is on its road`);
  const near = things.filter(t => (t.road ? t.road === a.at.road : R.ring && t.di === R.di) && Math.abs(t.s - a.at.s) < 30 && t.name);
  // the car meet is the one place where you do meet somebody
  ok(near.every(t => t.name === 'meet-bay'), `${id}: ${a.at.name} is only metres from ${near.map(t => t.name)}`);
}

// a new player, an old one
{
  const k = fresh({});
  ok(!C.willing(k.state).length && !C.members(k.state).length && !C.news(k.state).length, 'nobody at the start');
  ok(k.state.rise?.crew === undefined, 'nothing saved until there is something');
  ok(!C.join(k.state, 'riku'), 'nobody joins who was not beaten');
  k.state.rec = { riku: [1, 0] };
  ok(C.willing(k.state).includes('riku'), 'the first one is there after one battle');
  const o = full();
  ok(C.willing(o.state).length === C.IDS.length, 'an old save finds all it has beaten at once');
  ok(C.news(o.state).length === C.IDS.length && !C.news(o.state).length, 'told once, together');
}
// a whole story, paid once
{
  let most = 0,
    cash = 0,
    fans = 0;
  for (const id of C.IDS) {
    const k = full(),
      s = k.state;
    ok(C.join(s, id) && !C.join(s, id) && C.seated(s, id) && C.loyalty(s, id) === 1, id + ' joins once');
    ok(!C.finish(s, id, 2) && !C.finish(s, id, 3), id + ': no step out of turn');
    const a = C.PEOPLE[id].ask;
    let n = 0;
    while (C.story(s, id).ready && n++ < 1e5) if (C.count(s, a.k, ['clean', 'roll', 'chain'].includes(a.k) ? a.n : Math.max(1, a.n / 7)) === id) break;
    for (const step of [1, 2, 3]) {
      const st = C.story(s, id);
      if (!st.ready) C.ride(s, st.left + 0.01);
      const p = C.finish(s, id, step);
      ok(p && p.fans > 0, `${id} step ${step} pays`);
      ok(!C.finish(s, id, step), `${id} step ${step} pays once`);
      cash += p?.cash || 0;
      fans += p?.fans || 0;
      ok(reads(JSON.parse(JSON.stringify(s))), `${id} after step ${step} reads`);
    }
    C.ride(s, 100);
    ok(C.loyalty(s, id) === 5 && C.story(s, id).kind === 'done', id + ' has five lamps in the end');
    const g = C.gives(s, id);
    for (const [q, v] of Object.entries(C.PEOPLE[id].perks)) ok(Math.abs(g[q] - v) < 1e-9, `${id} gives all of ${q}`);
    most = Math.max(most, C.moveOf(s, id).long);
  }
  console.log(`     all ${C.IDS.length} stories: ¥${cash.toLocaleString('en')}, ${fans} fans; ${C.IDS.length * C.LAST} km together for every lamp`);
}
// four seats
{
  const s = full().state;
  C.IDS.slice(0, 6).forEach(id => C.join(s, id));
  ok(C.members(s).length === C.SEATS && C.joined(s).length === 6, 'four sit, the rest wait');
  const [a] = C.members(s),
    w = C.IDS[5];
  ok(!C.seat(s, w) && C.seat(s, w, a) && C.seated(s, w) && !C.seated(s, a), 'a swap needs a name');
  C.stand(s, w);
  ok(C.members(s).length === 3, 'a seat comes free');
  const sum = C.perks(s) || {};
  for (const k in sum) ok(PERKS[k], 'sum: ' + k);
}
// random saves, there and back
for (let i = 0; i < N; i++) {
  const k = full(),
    s = k.state;
  for (let j = 0; j < 25; j++) {
    const id = pick(C.IDS);
    [
      () => C.join(s, id),
      () => C.seat(s, id, pick(C.members(s).concat(null))),
      () => C.stand(s, id),
      () => C.ride(s, rnd() * 20),
      () => C.count(s, pick(Object.keys(C.KINDS)), rnd() * 9000),
      () => C.finish(s, id, 1 + ((rnd() * 3) | 0)),
      () => C.news(s),
    ][(rnd() * 7) | 0]();
    ok(C.members(s).length <= C.SEATS && C.members(s).every(x => C.joined(s).includes(x)), 'seats hold only who has joined');
  }
  const t = JSON.parse(JSON.stringify(s));
  ok(reads(t), 'random save reads');
  ok(JSON.stringify(back(k).state.rise?.crew) === JSON.stringify(s.rise?.crew), 'nothing lost on loading');
}
// broken ones never throw
const junk = [null, 5, 'x', [], {}, { in: 3 }, { in: { riku: 7, nobody: { st: 9 } }, four: ['nobody', 'riku', 'riku', 4], told: 'no' }, { in: { mari: { st: -4, km: 'a', n: NaN } }, four: { a: 1 } }, { in: { mari: { st: 99, km: 1e99, n: -5 } }, four: C.IDS }];
for (const j of junk) {
  try {
    const k = fresh({}),
      t = JSON.parse(JSON.stringify(k.state));
    t.rise = { crew: j };
    const c = new Career(t);
    ok(C.members(c.state).every(x => C.joined(c.state).includes(x)) && C.members(c.state).length <= C.SEATS, 'broken: ' + JSON.stringify(j));
    C.perks(c.state);
    C.share(c.state);
    ok(reads(JSON.parse(JSON.stringify(c.state))), 'mended: ' + JSON.stringify(j));
  } catch (e) {
    ok(false, `throws on ${JSON.stringify(j)}: ${e.message}`);
  }
}
// tips are paid by the clock, never wildly
for (let i = 0; i < 200; i++) {
  const s = full().state;
  C.join(s, 'riku');
  const p = C.tipPay(s, 'riku', 1 + ((rnd() * 5) | 0)),
    t = C.tipTime(700 + rnd() * 1600, rnd() * 700, (rnd() * 5) | 0);
  ok(p >= 5000 && p <= 200000 && t > 25 && t < 260, `tip ¥${p} in ${t} s`);
}
if (process.argv.includes('SHOW=1')) for (const id of C.IDS) console.log(`     ${id.padEnd(8)} ${C.PEOPLE[id].move.padEnd(8)} tier ${C.PEOPLE[id].tier}  ${C.askText(id)}`);
console.log(bad ? `NOT fine: ${bad} of ${checks}` : `fine, ${checks} checks`);
process.exit(bad ? 1 : 0);
