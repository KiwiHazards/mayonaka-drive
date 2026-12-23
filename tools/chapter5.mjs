// node tools/chapter5.mjs OLD_DIR : saves from before the last night got its events, read by both builds. OLD_DIR is a build without them.
// For fresh, middle, finale open, finale won and everything done: every old event's status, cash, fans, chapter, who is about, what
// rivals drive, what a highway battle pays and what may be staked for pink slips are the same; the finale is as it was. Exits with 1.
import path from 'path';
const old = process.argv[2];
if (!old) throw Error('node tools/chapter5.mjs OLD_DIR');
const A = await import(path.resolve(old, 'js/career.js')),
  B = await import('../js/career.js'),
  SA = await import(path.resolve(old, 'js/slips.js')),
  SB = await import('../js/slips.js');
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  console.log(c ? 'ok  ' : 'BAD ', m);
};
const WHO = [...new Set([1, 2, 3, 4, 5].flatMap(A.rivalsFor))]; // everyone met on the loop
const added = B.EVENTS.filter(e => e.beside && !e.late && e.chapter === 5); // the later packs: tools/patrol.mjs, tools/fast.mjs
ok(added.length === 6 && added.every(e => e.chapter === 5 && !e.boss && !e.needFans && !e.cls), 'six new events, all chapter 5, none a boss, none gated');
ok(A.EVENTS.every((e, i) => B.EVENTS[i]?.id === e.id && JSON.stringify(B.EVENTS[i]) === JSON.stringify(e)), 'the old events are untouched and in their old order');

const upto = (c, over = {}) => ({
  cash: 5e6,
  fans: 60000,
  current: 'raiden',
  cars: { raiden: { parts: { engine: 2 } }, tsubame: {}, gekko: {} },
  done: Object.fromEntries(A.EVENTS.filter(c).map(e => [e.id, { medal: 'gold', best: 100 }])),
  stats: { km: 420, topKmh: 300, skillBest: 9000 },
  ...over,
});
const SAVES = {
  fresh: { cars: { momo: {} }, current: 'momo' },
  middle: upto(e => e.chapter < 3, { fans: 9000 }),
  'finale open': upto(e => e.chapter < 5),
  'finale open, only the bosses': upto(e => e.boss && e.chapter < 5, { fans: 28000 }),
  'finale short of fans': upto(e => e.boss && e.chapter < 5, { fans: 100 }),
  'finale won': upto(e => e.chapter < 5 || e.id === 'final'),
  'everything done': upto(() => true),
};
const seen = (M, S, save) => {
  const c = new M.Career(JSON.stringify(save));
  return {
    state: { ...c.state, ending: undefined },
    chapter: c.chapter(),
    status: A.EVENTS.map(e => `${e.id}:${c.status(e.id).status}:${c.status(e.id).reason}`),
    about: M.rivalsFor(c.chapter()),
    drive: WHO.map(r => c.rivalCar(r)),
    parts: c.rivalParts(),
    prize: WHO.map(r => [r, c.prize(r)]),
    stake: WHO.map(r => [
      r,
      S.offerKind(c, r),
      Object.keys(c.state.cars).map(k => S.canStake(c, r, k)),
    ]),
    only: Object.keys(c.state.cars).map(k => S.onlyCarFor(c, k)?.id || null),
  };
};
for (const [name, save] of Object.entries(SAVES)) {
  const a = seen(A, SA, save),
    b = seen(B, SB, save);
  for (const k in b.state) if (!(k in a.state)) delete b.state[k]; // kept by something the old build did not have
  const
    diff = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  ok(!diff.length, `${name}: chapter ${b.chapter}, ¥${b.state.cash}, ${b.state.fans} fans, ${Object.keys(b.state.done).length} of ${B.EVENTS.length} cleared, finale ${b.status.find(s => s.startsWith('final:')).split(':')[1]}${diff.length ? ': differs in ' + diff : ''}`);
  const c = new B.Career(JSON.stringify(save)),
    open = added.filter(e => c.status(e.id).status === 'open').length;
  ok(open === (c.chapter() === 5 ? 6 : 0), `  ${open} new events open`);
  ok(c.state.ending === 0, '  the ending not yet offered');
}
// winning the finale and every new one: money and fans only go up, and the finale pays and unlocks what it did
const win = (M, id) => {
  const c = new M.Career(JSON.stringify(SAVES['finale open']));
  return [c.finish(id, { won: true, time: 200 }), c.state.cash, c.state.fans];
};
const [ra, ...wa] = win(A, 'final'),
  [rb, ...wb] = win(B, 'final');
// a boss is worth a prototype token now, and the finale opens the events for class X cars (tools/xclass.mjs)
rb.unlocked = rb.unlocked.filter(u => u.kind !== 'token' && u.id !== 'zero1');
ok(JSON.stringify(wa) === JSON.stringify(wb) && JSON.stringify(ra) === JSON.stringify(rb), `the finale pays ¥${rb.cash} and ${rb.fans} fans, as before`);
const c = new B.Career(JSON.stringify(SAVES['finale open']));
for (const e of added) {
  const cash = c.state.cash,
    out = c.finish(e.id, { won: true, place: 1, time: 1, score: e.type === 'drift' ? 1e5 : 1 });
  ok(out.medal === 'gold' && c.state.cash > cash && c.status('final').status === 'open', `${e.id}: gold ¥${out.cash}, ${out.fans} fans, the finale still open`);
}
const kept = new B.Career({ ...SAVES['finale won'], ending: 2 });
ok(kept.state.ending === 2 && new B.Career(kept.toJSON()).state.ending === 2, 'the watched mark is kept');
kept.replace({});
ok(kept.state.ending === 0, 'and does not carry over to another save');
console.log(bad ? `${bad} FAILED` : 'chapter 5 ok');
process.exit(bad ? 1 : 0);
