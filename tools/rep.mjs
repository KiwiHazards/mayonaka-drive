// node tools/rep.mjs [SEED=1] : your name in Node: points, ranks and the name that follows how you drive, how long it takes, a save from
// before, invitations and what they pay, fame, perks and paint, everything said, broken saves, a reload after each step. Exits with 1.
import { Career, EVENTS, RIVALS, eventById } from '../js/career.js';
import * as R from '../js/rep.js';
import * as rise from '../js/rise.js';
import * as M from '../js/messages.js';
import { NAMED } from '../js/rep-lines.js';
import { EFFECTS } from '../js/perks.js';
import { reads } from '../js/readable.js';
import { CUP_FACES } from '../js/cup-faces.js';

let bad = 0,
  checks = 0,
  seed = +(process.argv.find(a => a.startsWith('SEED='))?.slice(5) || 1);
const ok = (v, t) => (checks++, v || (bad++ < 40 && console.log('BAD', t)), v),
  copy = o => JSON.parse(JSON.stringify(o)),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647),
  pick = a => a[Math.floor(rnd() * a.length)];
const reload = (c, why) => {
  const raw = c.toJSON(),
    n = new Career(copy(raw));
  ok(reads(raw) && same(n.toJSON().rise, raw.rise), `${why}: a reload changes it ${JSON.stringify(raw.rise)} ${JSON.stringify(n.toJSON().rise)}`);
  return n;
};
const fresh = () => {
  const c = new Career(null);
  c.pickStarter('momo');
  return c;
};

// ---------- nobody yet ----------
{
  const c = fresh();
  ok(R.known(c.state) === null && !R.title(c.state) && !R.perks(c.state) && !R.paints(c.state).length && !c.state.rise, 'a new driver has no name');
  ok(R.INVITES.every(i => !R.open(c.state, i)), 'invitations for nobody');
  ok(R.worth('trap', { stars: 0 }) === null && R.worth('battle', { won: false }) === null && R.worth('chain', {}) === null, 'points for nothing');
}
// ---------- an hour of each kind of driving, again and again: when each rank comes ----------
const HOUR = {
  drift: [...Array(55).fill(['slide', { pts: 300 }]), ['zone', { id: 'z', value: 0 }], ...Array(2).fill(['event', { e: eventById('drift1'), out: { medal: 'gold', first: true } }])],
  outlaw: [...Array(8).fill(['escape', { report: { heat: 2, out: 1 } }]), ...Array(8).fill(['takedown', {}]), ['event', { e: eventById('shake1'), out: { medal: 'silver', first: true } }]],
  race: [...Array(6).fill(['event', { e: eventById('race2'), out: { medal: 'silver', first: true } }]), ...Array(4).fill(['battle', { won: true }]), ...Array(100).fill(['near', {}]), ...Array(6).fill(['trap', { stars: 2 }])],
  night: [...Array(6).fill(['taxi', { good: true }]), ...Array(35).fill(['cleankm', {}]), ['event', { e: eventById('tofu1'), out: { medal: 'gold', first: true } }], ['job', { first: true }]],
};
for (const way of R.WAYS) {
  let c = fresh(),
    min = 0;
  const when = [],
    list = HOUR[way];
  let named = 0;
  while (when.length < 5 && min < 6000) {
    for (const [k, d] of list) {
      min += 60 / list.length;
      const w = R.worth(k, d);
      if (!w) continue;
      ok(w[0] === way, `${k} counts for ${w[0]}`);
      const g = R.gain(c.state, ...w);
      if (g.name) named ||= min;
      if (g.up) when.push(Math.round(min));
    }
    // an invitation as soon as it is open
    for (const i of R.INVITES) if (i.way === way && R.open(c.state, i) && !R.kept(c.state, i)) {
      min += 5;
      const g = R.keepInvite(c.state, i, rnd() < 0.3);
      if (g.up) when.push(Math.round(min));
    }
    c = reload(c, way);
  }
  console.log(`${way}: ranks after ${when.map(m => (m < 60 ? m + ' min' : (m / 60).toFixed(1) + ' h')).join(', ')}`);
  ok(when[0] <= 20 && when[4] >= 11 * 60 && when[4] <= 26 * 60, `${way}: pace ${when}`);
  ok(R.known(c.state) === way && named <= 20 && R.rank(c.state, way) === 5, way + ': the name');
  ok(R.paints(c.state)[0] === 18 && rise.paintsOf(c.state).includes(18), way + ': the paint');
  const p = R.perks(c.state);
  for (const id in p) ok(EFFECTS[id] && p[id] >= EFFECTS[id].min && p[id] <= EFFECTS[id].max, `${way}: ${id} ${p[id]}`);
  // somebody who drives another way from now on is called something else after an evening, and keeps the rank
  const other = R.WAYS[(R.WAYS.indexOf(way) + 1) % 4];
  let n = 0;
  while (R.known(c.state) === way && n < 5000) (R.gain(c.state, other, 5), (n += 5));
  ok(R.known(c.state) === other && n > 200 && n < 900, `${way}: the name changes after ${n} points of ${other}`);
  ok(R.rank(c.state, way) === 5 && R.paints(c.state).length === 1, way + ': the old rank stays');
  // and does not flicker between two
  let turns = 0;
  for (let i = 0; i < 400; i++) turns += !!R.gain(c.state, i % 2 ? way : other, 6).name;
  ok(turns <= 1, `${way}: the name flickers, ${turns}`);
}

// ---------- a save from before ----------
{
  const c = fresh();
  for (const e of EVENTS.slice(0, 60)) c.state.done[e.id] = { medal: 'silver', best: e.type === 'tofu' ? 0.9 : e.type === 'shake' ? 0 : 50 };
  c.state.stats.km = 400;
  const before = JSON.stringify(c.toJSON()),
    was = R.points(c.state);
  ok(R.known(c.state) === 'race' && R.rank(c.state, 'race') >= 2, 'an old driver has a name at once: ' + JSON.stringify(was));
  ok(JSON.stringify(c.toJSON()) === before, 'asking writes something');
  R.gain(c.state, 'night', 4);
  ok(R.points(c.state).race === was.race && R.points(c.state).night === was.night + 4, 'what was there is counted once');
  reload(c, 'old save');
  for (const e of EVENTS) c.state.done[e.id] = { medal: 'gold', best: 50 };
  delete c.state.rise;
  Object.assign(c.state, { wanted: { total: 1e8 }, taxi: { good: 9999, reg: {} } });
  for (const w of R.WAYS) ok(R.rank(c.state, w) < 5, 'the top rank for nothing: ' + w);
}

// ---------- invitations ----------
ok(!R.missing().length, 'no such event: ' + R.missing());
ok(new Set(R.INVITES.map(i => i.id)).size === 16 && R.WAYS.every(w => R.INVITES.filter(i => i.way === w).length === 4), 'four for each way');
for (const i of R.INVITES) {
  ok(RIVALS[i.who] && CUP_FACES.includes(i.who) && (i.rivals || []).every(r => RIVALS[r]), i.id + ': who');
  ok(i.text.length < 190 && i.task.length < 90 && i.fine && !/[—–]/.test(i.text + i.task + i.name + i.fine) && /[.?!]$/.test(i.text) && !/[.]$/.test(i.task), i.id + ': words');
  if (i.type === 'drift') ok(i.set.target.length === 3 && i.set.target[0] <= i.set.target[2], i.id + ': target');
  ok(!EVENTS.some(e => e.id === 'rep-' + i.id), i.id);
  const c = fresh();
  c.state.done.final = { medal: 'gold', best: 1 };
  R.gain(c.state, i.way, R.RANKS[R.needs(i) - 1] - R.points(c.state)[i.way] - 1);
  ok(!R.open(c.state, i), i.id + ' opens too early');
  R.gain(c.state, i.way, 2);
  ok(R.open(c.state, i), i.id + ' stays shut');
  const cash = c.state.cash,
    a = R.keepInvite(c.state, i, false),
    b = R.keepInvite(c.state, i, true),
    d = R.keepInvite(c.state, i, true);
  ok(a.first && !b.first && a.cash > b.cash && b.cash > d.cash && c.state.cash === cash + a.cash + b.cash + d.cash, i.id + ': pay');
  ok(R.kept(c.state, i) === 2 && R.keepInvite(c.state, i, false) && R.kept(c.state, i) === 2, i.id + ': a perfect one stays perfect');
  reload(c, i.id);
}

// ---------- fame ----------
{
  const c = fresh();
  c.state.fans = 1e6;
  ok(!R.famed(c.state) && R.fameOf(c.state) === 0, 'fame before Moonrise');
  c.state.done.final = { medal: 'gold', best: 1 };
  c.state.fans = 61000;
  const cash = c.state.cash,
    f = R.famed(c.state);
  ok(f?.n === 1 && c.state.cash === cash + f.paid && !R.famed(c.state), 'the first rank of fame, once');
  c.state.fans = 1e6;
  const g = R.famed(c.state);
  ok(g.n === 5 && g.paid === R.FAME.slice(1).reduce((a, x) => a + x.cash, 0) && !R.famed(reload(c, 'fame')), 'the rest at once');
  for (const id of Object.keys(R.perks(c.state))) ok(EFFECTS[id], id);
}

// ---------- what is said ----------
const said = [...Object.values(NAMED).flat(), ...Object.values(R.CITY).flat(), R.NOBODY, ...R.FAME.map(f => f.text)];
for (const l of said) ok(l.length <= 110 && !/[—–]/.test(l) && /[.?!]$/.test(l) && l === l.trim(), 'line: ' + l);
ok(new Set(said).size === said.length, 'a line said twice');
ok(same(Object.keys(NAMED).sort(), Object.keys(M.TEXT).sort()), 'everybody who writes has something to say');
for (const w of R.WAYS)
  for (let n = 1; n <= 5; n++) {
    const id = R.caller(w, n),
      s = fresh().state;
    ok(M.TEXT[id]?.[R.kindOf(w)]?.length === 1 && M.tell(s, id, R.kindOf(w)), `${w} ${n}: nobody rings`);
    s.mail.s = 1e9;
    s.stats.km = 1000;
    const m = M.deliver(s);
    ok(m && !m.o && M.lines(m)[0] === NAMED[id][R.WAYS.indexOf(w)] && reads(new Career(copy(s)).toJSON()), `${w} ${n}: the message`);
  }
{
  const c = fresh();
  ok(!R.spoken(c.state, 'riku', 0), 'a line for nobody');
  R.gain(c.state, 'night', 70);
  const l = [0, 1].map(v => R.spoken(c.state, 'riku', v)).filter(Boolean);
  ok(l.length === 1 && l[0] === NAMED.riku[3] && !R.spoken(c.state, 'domon', 0), 'every other visit');
}

// ---------- broken and random saves ----------
const good = fresh();
for (const x of [1, 'x', [], {}, null, { p: 3 }, { p: [] }, { p: { drift: 'a', outlaw: NaN, race: -3, night: 1e99 }, name: 'king', won: 7, fame: 90 }, { p: {}, r: 'x', won: { d1: 5, zz: 1 }, fame: -1 }]) {
  let c;
  try {
    c = new Career({ ...copy(good.toJSON()), rise: { rep: x } });
    ok(reads(c.toJSON()) && R.WAYS.every(w => R.points(c.state)[w] >= 0) && R.fameOf(c.state) === 0, 'broken: ' + JSON.stringify(x));
    R.gain(c.state, 'drift', 5);
    reload(c, 'broken ' + JSON.stringify(x));
  } catch (e) {
    ok(false, `threw: ${JSON.stringify(x)} ${e.message}`);
  }
}
let c = fresh();
for (let i = 0; i < 1500; i++) {
  const q = rnd();
  if (q < 0.8) R.gain(c.state, pick(R.WAYS), rnd() * 40);
  else if (q < 0.9) {
    const v = R.INVITES.filter(x => R.open(c.state, x));
    if (v.length) R.keepInvite(c.state, pick(v), rnd() < 0.4);
  } else {
    c.state.done.final ||= { medal: 'gold', best: 1 };
    c.state.fans += 900;
    R.famed(c.state);
  }
  if (i % 5 === 0) c = reload(c, 'random ' + i);
}
console.log(`${checks} checks, ${bad} bad`);
process.exit(bad ? 1 : 0);
