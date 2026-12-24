// The rival who learns you, in Node: the counters and their forgetting, what a save keeps, every line held against the
// numbers it speaks of, what their car does with a habit, and the six events. Exits with 1.
import * as R from '../js/shadow.js';
import * as L from '../js/shadow-lines.js';
const { Career, EVENTS, RIVALS, rivalsFor } = await import('../js/career.js');
const { BOSSES } = await import('../js/takedown.js');
const dawn = await import('../js/dawn.js');

let bad = 0,
  n = 0;
const ok = (v, what) => {
  n++;
  if (!v) (bad++, console.log('NOT', what));
};
let seed = 7;
const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647);

// counters and forgetting
const st = { done: {} };
for (let i = 0; i < 60; i++) R.learn(st, { side: [1, 0] });
ok(R.habits(st).side.share === 1 && R.habits(st).side.strength === 1, 'always left is a full habit');
ok(st.shadow.h.side[0] < 1 / (1 - R.FADE) + 0.1, 'old counts fade, the sum stays small');
let k = 0;
while (R.habits(st).side.dir === 0 && k < 100) (R.learn(st, { side: [0, 1] }), k++);
ok(k >= 8 && k <= 20, 'a changed habit shows after ' + k + ' times');
const mix = { done: {} };
let worst = 0;
for (let i = 0; i < 400; i++) {
  R.learn(mix, { brake: i % 2 ? [1, 0] : [0, 1] });
  if (i > 10) worst = Math.max(worst, R.habits(mix).brake.strength);
}
ok(worst === 0, 'one and then the other is never a habit');
ok(R.lean([2, 0]).strength === 0, 'twice is not a habit');
ok(R.lean().strength === 0 && R.lean([0, 0]).n === 0, 'nothing seen');

// keys in any order: what matters is that nothing is lost or changed
const plain_ = v => (v && typeof v === 'object' ? JSON.stringify(Object.keys(v).sort().map(k => [k, plain_(v[k])])) : JSON.stringify(v));
// a save: only once there is something, cleaned, never throwing, and a clean one comes back exactly
ok(!('shadow' in new Career(null).state), 'no key on a new save');
for (const junk of [1, 'x', [], {}, { h: 4 }, { h: { side: 'no' } }, { h: { side: [-1, NaN] }, told: -3 }, { told: 'many' }]) {
  const c = new Career({ shadow: junk });
  ok(!c.state.shadow, 'junk is dropped: ' + JSON.stringify(junk));
}
ok(new Career({ shadow: { h: { side: [1e99, 2] }, told: 77 } }).state.shadow.told === 6, 'too much is cut down');
for (let i = 0; i < 500; i++) {
  const c = new Career(null);
  c.pickStarter('tsubame');
  for (let j = 0; j < 1 + rnd() * 30; j++)
    R.learn(c.state, Object.fromEntries(R.KEYS.map(key => [key, [Math.floor(rnd() * 4), Math.floor(rnd() * 4)]])));
  if (rnd() < 0.5) (c.state.shadow ||= {}).told = 1 + Math.floor(rnd() * 6);
  const saved = plain_(c.toJSON()),
    again = plain_(new Career(c.toJSON()).toJSON());
  if (saved !== again) {
    ok(false, 'a clean save comes back exactly: ' + saved.slice(-200) + ' / ' + again.slice(-200));
    break;
  }
}
ok(true, '500 saves round trip');

// their paint: only after the sixth duel, and it stays on over a reload
const won = new Career(null);
won.pickStarter('tsubame');
ok(won.setLook && !won.page, 'no paint at first');
won.state.cars.tsubame.look.paint = R.SHADOW_PAINT;
ok(new Career(won.toJSON()).state.cars.tsubame.look.paint < R.SHADOW_PAINT, 'not worn without winning');
for (let i = 1; i <= 6; i++) won.state.done['shadow' + i] = { medal: 'gold', best: 100 };
ok(won.page && new Career(won.toJSON()).state.cars.tsubame.look.paint === R.SHADOW_PAINT, 'worn after all six, and kept');
ok(R.whoIs(won.state).name === R.REVEAL.name && R.whoIs({ done: {} }).name === 'No name', 'the name only at the end');

// the events: at the end, one after another, from chapter 3, counting for nothing else
const six = EVENTS.filter(e => e.shadow);
const from = EVENTS.indexOf(six[0]);
ok(
  six.length === 6 && six.every((e, i) => EVENTS[from + i].id === 'shadow' + (i + 1)) && EVENTS.slice(from).every(e => e.late),
  'six, one after another, with nothing after them that counts',
);
ok(six.every(e => e.late && e.beside && e.type === 'duel' && e.chapter === 3 && e.closed && !e.rivals.length && !e.boss), 'late duels of chapter 3');
ok(new Set(six.map(e => e.spot)).size === 6, 'a new road each time');
const least = Math.min(...EVENTS.filter(e => e.chapter === 3 && !e.late).map(e => e.reward.cash));
ok(six.every(e => e.reward.cash >= least), 'pay no less than the cheapest of the chapter, ' + least);
ok(!RIVALS.shadow && !rivalsFor(3).includes('shadow'), 'never met elsewhere');
ok(BOSSES.has('shadow'), 'never taken down');
const c = new Career(null);
c.pickStarter('tsubame');
ok(c.status('shadow1').status === 'locked', 'locked in chapter 1');
c.state.done.boss1 = c.state.done.boss2 = { medal: 'gold', best: 100 };
ok(c.status('shadow1').status === 'open' && c.status('shadow2').status === 'locked', 'the first opens in chapter 3');
const money = c.state.cash,
  out = c.ended('shadow1', { won: true, time: 80, lead: 10 });
ok(out.medal === 'gold' && c.state.cash > money && c.status('shadow2').status === 'open', 'winning one opens the next');
ok(!out.unlocked.some(u => u.kind === 'paint'), 'no paint yet');
for (let i = 2; i < 6; i++) c.ended('shadow' + i, { won: true, time: 80 });
ok(c.ended('shadow6', { won: true, time: 80 }).unlocked.some(u => u.kind === 'paint'), 'the sixth gives the paint');
ok(dawn.all({ dawn: Object.fromEntries(EVENTS.filter(e => !e.late).map(e => [e.id, 1])) }, EVENTS), 'not needed for the dawn title');

// every line, held against the counters it came from
const lineCheck = (state, lines) => {
  const h = R.habits(state);
  for (const line of lines.slice(1)) {
    if (line === L.UNSEEN) ok(R.KEYS.every(key => !h[key].strength && h[key].n < 6), 'unseen is true');
    else if (line === L.MIXED) ok(R.KEYS.every(key => !h[key].strength), 'mixed is true');
    else {
      const claim = [
        ['side', 0, /You pass on the left/],
        ['side', 1, /You pass on the right/],
        ['brake', 0, /brake late/],
        ['brake', 1, /brake early/],
        ['nitro', 0, /nitro in the first half/],
        ['nitro', 1, /nitro for the second half/],
        ['defend', 0, /you move across/],
        ['defend', 1, /you do not move/],
      ].find(x => x[2].test(line));
      ok(claim, 'a line with no rule: ' + line);
      if (!claim) continue;
      const [key, dir] = claim,
        pair = state.shadow.h[key],
        share = pair[dir] / (pair[0] + pair[1]);
      ok(share > 0.6 && pair[0] + pair[1] > 3, line + ' against ' + pair);
      const said = /About (\d+) times in 10/.exec(line);
      if (said) ok(Math.abs(said[1] / 10 - share) <= 0.05 + 1e-9, said[0] + ' against ' + share);
      if (/Every time, lately/.test(line)) ok(share >= 0.995, line + ' against ' + share);
      if (/Nearly every time/.test(line)) ok(share >= 0.95, line + ' against ' + share);
    }
    ok(!line.includes('—') && !line.includes('–'), 'no long dashes');
  }
};
for (let i = 0; i < 20000; i++) {
  const state = { done: {} };
  const lean = R.KEYS.map(() => rnd());
  for (let j = rnd() * 25; j > 0; j--)
    R.learn(state, Object.fromEntries(R.KEYS.map((key, q) => [key, rnd() < 0.5 ? [0, 0] : rnd() < lean[q] ? [1, 0] : [0, 1]])));
  lineCheck(state, L.message(state, 1 + (i % 6)));
  // after a duel: only what the plan held, and tonight's numbers as they were
  const p = R.plan(state, 1 + (i % 6)),
    seen = Object.fromEntries(R.KEYS.map(key => [key, [Math.floor(rnd() * 3), Math.floor(rnd() * 3)]])),
    s = L.learned(p, seen),
    top = L.known(p.h);
  if (!top.length) ok(/nothing/.test(s), 'nothing learned is said so');
  else {
    const t = /(\d+) times? out of (\d+)/.exec(s),
      a = seen[top[0]];
    ok(a[0] + a[1] ? t && +t[1] === a[p.h[top[0]].dir] && +t[2] === a[0] + a[1] : !t, 'tonight: ' + s + ' ' + a);
    ok(s.split('. ').length === 1, 'one sentence');
  }
}

// their car: nothing changes without a habit, more each duel with one, and doing the other thing turns it round
const none = { done: {} },
  left = { done: {} };
for (let i = 0; i < 30; i++) R.learn(left, { side: [1, 0], brake: [1, 0], nitro: [1, 0], defend: [1, 0] });
const m = { gap: 10, me: -2, lat: -3, to: -3, bend: 50, frac: 0.2, burning: true, bottle: 3, t: 0 };
const plain = R.drive(R.plan(none, 6), m);
ok(plain.to === m.to && plain.want === 1 && plain.pull === 0, 'no habit, no change');
let before = 0;
for (let level = 1; level <= 6; level++) {
  const p = R.plan(left, level),
    out = R.drive(p, m);
  ok(out.want > 1 && out.want <= 1.11 && R.ready(p, 'brake') > before, 'duel ' + level + ' is readier: ' + out.want.toFixed(3));
  before = R.ready(p, 'brake');
  ok(out.to < m.to, 'they sit to your left');
}
const p = R.plan(left, 6);
R.saw(p, 'brake', 1);
ok(Math.abs(R.ready(p, 'brake')) < 1e-9, 'once the other way and they are unsure');
R.saw(p, 'brake', 1);
ok(R.ready(p, 'brake') < -0.4 && R.drive(p, m).want < 1, 'twice and they are caught out');

console.log(bad ? `FAILED ${bad} of ${n}` : `all ${n} shadow checks passed`);
process.exit(bad ? 1 : 0);
