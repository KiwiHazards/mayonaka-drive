// Prize tickets: node tools/luck.mjs. Odds, the save written before any show, nothing paid twice, old and broken saves,
// the sure token, the free ticket once a night and a clock put back (exits with 1)
import * as L from '../js/luck.js';
import { tokens } from '../js/proto.js';
import { Career } from '../js/career.js';
import * as again from '../js/again.js';

let bad = 0;
const ok = (name, good, more = '') => {
  if (!good) bad++;
  console.log(`${good ? 'ok ' : 'BAD'} ${name}${more === '' ? '' : ': ' + more}`);
};
const save = (o = {}) => ({ cash: 0, fans: 0, done: {}, cars: {}, ...o });
const sorted = o => JSON.stringify(Object.entries(o).sort());
let seed = 7;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

ok('wheel has twelve plates, weights 1000', L.WHEEL.length === 12 && L.WHEEL.reduce((a, q) => a + q.w, 0) === 1000);
ok('drum weights 100', L.BALLS.reduce((a, q) => a + q.w, 0) === 100);
ok('24 figures in three sets', L.FIGURES.length === 24 && L.SETS.every(s => s.figures.length === 8));

for (const [id, list] of [
  ['wheel', L.WHEEL],
  ['drum', L.BALLS],
]) {
  const N = 200000,
    hit = list.map(() => 0),
    s = save({ luck: { got: 99999 } });
  for (let n = 0; n < N; n++) {
    s.luck.used = 0;
    delete s.luck.dry; // the odds alone, without the sure token
    hit[L.draw(s, id, { rand }).i]++;
  }
  const sum = list.reduce((a, q) => a + q.w, 0),
    off = Math.max(...list.map((q, i) => Math.abs(hit[i] / N - q.w / sum)));
  ok(`${id} comes out as its odds say`, off < 0.004, off.toFixed(4));
}

{
  const s = save({ luck: { got: 1 } });
  const out = L.draw(s, 'wheel', { chapter: 3, rand });
  ok('spent and paid before any show', L.tickets(s) === (out.tickets || 0) + L.clubLevel(s.fans) && s.cash === (out.cash || 0) && s.fans === (out.fans || 0));
  const again = L.cleanLuck(JSON.parse(JSON.stringify(s.luck)));
  ok('a reload keeps it', sorted(again) === sorted(s.luck), JSON.stringify(again));
  const poor = save({ luck: { got: 2, used: 0 } });
  ok('no go without the tickets', L.draw(poor, 'drum') === null && L.tickets(poor) === 2 && poor.cash === 0);
}

{
  // the sure token: never more than 24 wheel spins without one
  const s = save({ luck: { got: 99999 } });
  let run = 0,
    worst = 0,
    got = 0;
  for (let n = 0; n < 60000; n++) {
    s.luck.used = 0;
    const o = L.draw(s, 'wheel', { rand: () => (rand() * 0.97) });
    if (o.kind === 'token' || o.set) {
      if (o.kind === 'token') got++;
      run = 0;
    } else worst = Math.max(worst, ++run);
  }
  ok('a token within 25 spins', worst <= 24 && got > 0, worst);
  const never = save({ luck: { got: 99 } });
  const seen = Array.from({ length: 25 }, () => L.draw(never, 'wheel', { rand: () => 0 }).kind);
  ok('the 25th is the token when chance never gives it', seen[24] === 'token' && !seen.slice(0, 24).includes('token'));
  ok('and it counts for class X', tokens(never) === 1);
}

{
  const s = save({ luck: { got: 999 } });
  let sets = 0,
    doubles = 0;
  for (let n = 0; n < 900; n++) {
    const o = L.draw(s, 'capsule', { chapter: 1, rand });
    if (o.set) sets++;
    if (o.double) doubles++;
  }
  ok('all 24 collected, each set pays one token once', L.owned(s).length === 24 && sets === 3 && tokens(s) === 3);
  ok('a double is money', s.cash === doubles * L.BASE[0], doubles);
}

{
  const s = save();
  ok('first visit: one free ticket', L.freeDue(s, '2027-01-01') && L.visit(s, '2027-01-01') && L.tickets(s) === 1);
  ok('once a night', !L.visit(s, '2027-01-01') && L.tickets(s) === 1);
  ok('next night', L.visit(s, '2027-01-02') && L.tickets(s) === 2);
  ok('clock put back gives nothing', !L.visit(s, '2026-12-30') && L.tickets(s) === 2);
  ok('and again forward to the same night', !L.visit(s, '2027-01-02') && L.tickets(s) === 2);
  ok('a broken date gives nothing', !L.visit(s, 'soon'));
}

{
  const done = Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['e' + i, { medal: 'gold' }]));
  const old = save({ done, fans: 31000, cups: { sodium: [1, 3, 2] } });
  ok('an old save brings ten', L.tickets(old) === L.WELCOME, L.tickets(old));
  L.visit(old, '2027-01-01');
  ok('and the free one', L.tickets(old) === L.WELCOME + 1);
  old.done.duel1 = { medal: 'gold' };
  ok('a new gold duel adds two', L.tickets(old) === L.WELCOME + 3);
  old.done.duel1 = { medal: 'gold' };
  ok('the same again adds nothing', L.tickets(old) === L.WELCOME + 3);
  const young = save({ done: { a: { medal: 'gold' }, b: { medal: 'silver' } } });
  ok('a new player has what he has earned', L.tickets(young) === 1);
  L.listDone(young);
  ok("tonight's list: two", L.tickets(young) === 3);
}

{
  for (const raw of [null, 5, 'x', []]) ok('broken: ' + JSON.stringify(raw), L.cleanLuck(raw) === null);
  const c = L.cleanLuck({ used: -3, got: 'z', base: -1e99, caps: ['cars0', 'cars0', 'nope'], paint: [19, 3], sets: {}, night: '2027-13-40' });
  ok('broken fields are dropped', JSON.stringify(c) === '{"caps":["cars0"],"paint":[19]}', JSON.stringify(c));
}
{
  // another night (js/again.js): the hall's book stays, and a medal won a second time gives no second ticket
  const c = new Career(),
    st = c.state;
  c.pickStarter('tsubame');
  st.done.final = { medal: 'gold', best: 100 };
  st.done.duel1 = { medal: 'gold', best: 50 };
  st.luck = { used: 2, night: '2027-01-01', dry: 7, caps: ['cars0'], got: 3 };
  const before = [L.tickets(st), JSON.stringify(st.luck)];
  again.begin(st);
  ok('another night keeps the book', L.tickets(st) === before[0] && JSON.stringify(st.luck) === before[1], before[0]);
  c.finish('duel1', { place: 1, time: 40, won: true });
  ok('a medal won again gives no second ticket', L.tickets(st) <= before[0] + (L.clubLevel(st.fans) - 0) && st.done.duel1.medal === 'gold', L.tickets(st));
  ok('and no second free one the same night', !L.visit(st, '2027-01-01'));
  const back = new Career();
  back.replace(JSON.parse(JSON.stringify(st)));
  ok('a reload in another night keeps it', L.tickets(back.state) === L.tickets(st) && L.dry(back.state) === 7 && L.owned(back.state).length === 1);
}
process.exit(bad ? 1 : 0);
