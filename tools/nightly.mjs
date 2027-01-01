// node tools/nightly.mjs : tonight's list in Node. 400 days for saves of every chapter, midnight, a clock set back, broken saves,
// no double pay, and what a week of it pays beside the same time spent in events. Exits with 1.
const { Career, CAR_IDS, CAR_STATS, CLASSES, EVENTS, TRAPS, rivalsFor, eventLength, PAR_KMH } = await import('../js/career.js'),
  N = await import('../js/nightly.js');
let bad = 0;
const ok = (c, what) => {
  if (!c && ++bad < 30) console.log('FAIL', what);
};
const J = c => JSON.stringify(c.toJSON());
/** A save at a chapter: the bosses before it beaten, and share of the other events of the chapters so far */
function save(ch, cars, share = 0.6, extra = {}) {
  const done = {};
  EVENTS.forEach((e, i) => {
    if (e.chapter < ch ? e.boss || (i % 10) / 10 < share : e.chapter === ch && !e.boss && (i % 10) / 10 < share - 0.3)
      done[e.id] = { medal: 'silver', best: e.type === 'drift' ? 9000 : 90 };
  });
  return { cash: 1000, fans: 60000, cars, current: Object.keys(cars)[0], done, ...extra };
}
const one = { momo: {} },
  maxed = Object.fromEntries(CAR_IDS.filter(id => !CAR_STATS[id].find).map(id => [id, { parts: { engine: 3, tyres: 3, turbo: 3, brakes: 3 } }])),
  some = { tsubame: { parts: { engine: 1 } }, momo: {} };
const SAVES = [
  ['new, one car', { current: 'momo', cars: one }],
  ['new, tsubame', { current: 'tsubame', cars: { tsubame: {} } }],
  ...[1, 2, 3, 4, 5].flatMap(ch => [
    [`chapter ${ch}, two cars`, save(ch, some)],
    [`chapter ${ch}, everything`, save(ch, maxed, 1.4)],
    [`chapter ${ch}, little done`, save(ch, one, 0.1)],
  ]),
];

/** Is this task open to this save? Said again here, not with the generator's own helpers */
function possible(c, q) {
  const e = q.ev && EVENTS.find(x => x.id === q.ev),
    own = Object.keys(c.state.cars),
    pass = Object.keys(c.state.done).some(id => EVENTS.find(x => x.id === id)?.road === 'pass') || !!c.state.traps['trap-pass'];
  if (e) {
    if (e.type === 'shake' || e.id === 'final' || e.chapter > c.chapter() || c.status(e.id).status === 'locked') return 'event ' + e.id;
    if (e.road === 'pass' && !pass) return 'pass not reached';
    if (!own.some(id => !e.cls || CLASSES.indexOf(c.rating(id).class) <= CLASSES.indexOf(e.cls))) return 'no car for ' + e.id;
  }
  if (q.k === 'model' && !own.includes(q.car)) return 'not owned';
  if (q.k === 'model' && e.cls && CLASSES.indexOf(c.rating(q.car).class) > CLASSES.indexOf(e.cls)) return 'car over class';
  if (q.k === 'class' && !own.some(id => c.rating(id).class === q.cls)) return 'class ' + q.cls;
  if (q.k === 'battle' && (c.chapter() < 2 || !rivalsFor(c.chapter()).length)) return 'battle too early';
  if (q.k === 'run' && (!e.to || e.city)) return 'not a run';
  if (q.k === 'tofu' && e.type !== 'tofu') return 'not tofu';
  if (q.k === 'trap') {
    const t = TRAPS.find(x => x.id === q.at),
      top = Math.max(...own.map(id => N.topKmh(c.spec(id))));
    if (t.road === 'pass' && !pass) return 'pass trap';
    if (q.t > top * 0.85 || q.t > t.stars[2]) return `trap ${q.t} of ${Math.round(top)}`;
  }
  if (q.k === 'trip' && !(q.t >= 15 && q.t < 400 && q.at !== q.to)) return 'trip ' + q.t;
  return '';
}

const START = N.dayNo('2026-01-01'),
  seen = {};
for (const [name, data] of SAVES) {
  const c = new Career(data),
    before = J(c);
  ok(!('nightly' in c.toJSON()), name + ': an old save gains nothing');
  let prev = null,
    repeats = 0;
  for (let d = 0; d < 400; d++) {
    const day = N.dayAt(START + d),
      list = N.deal(c, day, prev || []);
    ok(list?.filter(Boolean).length === 3, `${name} ${day}: not three`);
    if (!list) continue;
    ok(JSON.stringify(N.deal(c, day, prev || [])) === JSON.stringify(list), 'same date, same list');
    ok(new Set(list.map(q => q.k)).size === 3, `${name} ${day}: two of a kind`);
    for (const [i, q] of list.entries()) {
      seen[q.k] = (seen[q.k] || 0) + 1;
      const why = possible(c, q);
      ok(!why, `${name} ${day} ${q.k}: ${why}`);
      const p = N.pays(q, i),
        short = N.shortOf(q.c).reward;
      ok(p.cash > 0 && p.cash <= short.cash * 0.8 && p.fans > 0 && p.fans <= short.fans * 0.8, `${name}: reward ${q.k} ${p.cash}`);
      ok(N.words(q).text && N.progress(q) && !/\u2014|undefined|NaN/.test(JSON.stringify(N.words(q)) + N.progress(q)), 'words ' + q.k);
    }
    const sig = l => l.map(N.sign).sort().join(';');
    if (prev && sig(prev) === sig(list)) repeats++;
    prev = list;
  }
  ok(!repeats, `${name}: the same three ${repeats} times two days running`);
  ok(J(c) === before, name + ': dealing without keeping changed the save');
}
console.log(`dealt ${SAVES.length} saves x 400 days. Kinds:`, JSON.stringify(seen));
ok(N.KINDS.length >= 8 && N.KINDS.every(k => seen[k]), 'every kind turns up');

// ---- no Math.random
{
  const was = Math.random;
  let drawn = 0;
  Math.random = () => (drawn++, was());
  N.refresh(new Career(save(4, maxed)), '2026-03-03');
  Math.random = was;
  ok(!drawn, 'dealing drew from Math.random');
}

// ---- meeting each task, paid once
const fill = (c, q) => {
  const list = [];
  const say = (what, a) => list.push(...N.note(c, what, a));
  if (q.k === 'trap') say('trap', { id: q.at, kmh: q.t });
  if (q.k === 'chain') say('chain', { di: N.PLACES.find(p => p.id === q.at).di, points: q.t });
  if (q.k === 'slide') say('slide', { points: q.t + 1 });
  if (q.k === 'near') say('near', { count: q.t });
  if (q.k === 'clean') for (let i = 0; i < q.t * 20 + 2; i++) say('drive', { km: 0.05 });
  if (q.k === 'night') for (let i = 0; i < q.t * 20 + 2; i++) say('drive', { km: 0.05, night: true });
  if (q.k === 'battle') say('battle');
  if (q.k === 'hide') say('hidden', { count: 1 });
  if (q.k === 'drop') {
    ok(!N.note(c, 'fell', { count: 0 }).length, 'something down on nobody counts');
    say('fell', { count: 1 });
  }
  if (q.k === 'trip') say('trip', { time: q.t - 1 });
  if (['class', 'model', 'run', 'tofu'].includes(q.k))
    say('finish', { ev: q.ev, medal: 'bronze', cls: q.cls || 'D', car: q.car, clean: true, tray: 0.95 });
  return list;
};
const done = new Set();
for (const [name, data] of SAVES)
  for (let d = 0; d < 60; d++) {
    const c = new Career(data);
    N.refresh(c, N.dayAt(START + d));
    const n = c.state.nightly;
    let cash = c.state.cash,
      fans = c.state.fans,
      paid = 0;
    n.list.forEach((q, i) => {
      if (q.done) return;
      const want = N.pays(q, i),
        got = fill(c, q);
      const mine = got.find(x => x.i === i);
      ok(mine && mine.cash === want.cash && q.done === 1, `${name}: ${q.k} not met`);
      for (const x of got) ((paid += x.cash + (x.bonus?.cash || 0)), (fans += x.fans + (x.bonus?.fans || 0)));
      done.add(q.k);
    });
    ok(N.allDone(n) && n.streak === 1 && c.state.cash === cash + paid && c.state.fans === fans, name + ': all three');
    const after = J(c);
    n.list.forEach(q => fill(c, q));
    ok(J(c) === after, name + ': paid twice');
    const again = new Career(JSON.parse(after));
    ok(JSON.stringify(again.state.nightly) === JSON.stringify(n), name + ': does not come back from the save as it was');
    again.state.nightly.list.forEach(q => fill(again, q));
    ok(again.state.cash === c.state.cash, name + ': paid again after loading');
  }
ok(N.KINDS.every(k => done.has(k)), 'every kind met: ' + N.KINDS.filter(k => !done.has(k)));
{
  // wrong things do not count
  const c = new Career(save(3, maxed));
  c.state.nightly = {
    day: '2026-02-01',
    list: [
      { k: 'clean', c: 3, t: 3 },
      { k: 'run', c: 3, ev: 'city1', t: 1 },
      { k: 'class', c: 3, ev: 'clock1', cls: 'B', t: 1 },
    ],
  };
  N.note(c, 'drive', { km: 2 });
  N.touched(c);
  ok(c.state.nightly.list[0].n === 1, 'a knock takes one km');
  N.touched(c, -0.6);
  ok(c.state.nightly.list[0].n === 0.6, 'less with the skills');
  for (let i = 0; i < 3; i++) N.touched(c);
  ok(c.state.nightly.list[0].n === 0, 'never below nothing');
  N.note(c, 'drive', { km: 2 });
  N.note(c, 'finish', { ev: 'city1', medal: 'gold', clean: false, cls: 'A' });
  N.note(c, 'finish', { ev: 'clock1', medal: 'gold', cls: 'S' });
  N.note(c, 'finish', { ev: 'clock1', medal: null, cls: 'C' });
  ok(c.state.nightly.list.every(q => !q.done) && c.state.nightly.list[0].n === 2, 'a touch, the class and no medal');
}

// ---- days in a row, midnight, the clock set back
{
  const c = new Career(save(2, some)),
    day = i => N.dayAt(START + i),
    finish = () => c.state.nightly.list.forEach(q => fill(c, q));
  const rows = [];
  for (let i = 0; i < 8; i++) {
    ok(N.refresh(c, day(i)), 'a new list each day');
    const b = N.bonus(c.state.nightly),
      cash = c.state.cash;
    finish();
    rows.push([c.state.nightly.streak, b.cash]);
    ok(c.state.cash > cash, 'pays');
  }
  ok(rows.map(r => r[0]).join() === '1,2,3,4,5,6,7,8', 'streak ' + rows.map(r => r[0]));
  ok(rows[4][1] === rows[7][1] && rows[0][1] < rows[4][1], 'bonus stops growing after five: ' + rows.map(r => r[1]));
  ok(N.inRow(c.state.nightly, day(8)) === 8 && N.inRow(c.state.nightly, day(9)) === 0, 'a missed day loses the count');
  // missing a day costs nothing but the count
  const cash = c.state.cash;
  N.refresh(c, day(10));
  ok(c.state.cash === cash, 'nothing taken');
  finish();
  ok(c.state.nightly.streak === 1, 'count starts again');
  // midnight with a list half done
  N.refresh(c, day(11));
  const list = c.state.nightly.list;
  fill(c, list[0]);
  ok(N.started(c.state.nightly), 'half done');
  ok(!N.refresh(c, day(12)) && c.state.nightly.list === list, 'half done: kept over midnight');
  list.forEach(q => fill(c, q));
  ok(c.state.nightly.streak === 2 && c.state.nightly.last === day(11), 'finished after midnight counts for its own day');
  ok(N.refresh(c, day(12)), 'finished: the next one comes');
  fill(c, c.state.nightly.list[0]);
  ok(N.refresh(c, day(13), true) && !c.state.nightly.list.some(q => q.done), 'taken when asked for');
  // back in time
  finish();
  const kept = J(c);
  for (const d of [12, 5, -300]) ok(!N.refresh(c, day(d)) && !N.refresh(c, day(d), true), 'clock back: keep ' + d);
  c.state.nightly.list.forEach(q => fill(c, q));
  ok(J(c) === kept, 'clock back: no second pay');
  ok(!N.refresh(c, day(13)), 'and the same day again deals nothing');
}

// ---- broken saves
{
  const base = save(3, some),
    good = (() => {
      const c = new Career(base);
      N.refresh(c, '2026-05-05');
      return c.toJSON().nightly;
    })();
  const junk = [null, 5, 'x', [], {}, { day: 'soon' }, { day: '2026-13-45' }, { day: '2026-05-05' }, { day: '2026-05-05', list: 7 }];
  for (const k of ['k', 'c', 't', 'at', 'ev', 'n', 'done', 'car', 'cls', 'to'])
    for (const v of [null, -1, 1e99, 'zzz', {}, [], NaN, '__proto__', 'constructor'])
      junk.push({ ...good, list: good.list.map(q => ({ ...q, [k]: v })) });
  junk.push({ ...good, list: [good.list[0], null, good.list[2]] }, { ...good, streak: 1e9, last: 'x' }, { ...good, list: [...good.list, good.list[0]] });
  for (const x of junk) {
    let c;
    try {
      c = new Career({ ...base, nightly: x });
      N.refresh(c, '2026-05-05');
      c.state.nightly?.list.forEach(q => (N.words(q), N.progress(q), fill(c, q)));
      N.note(c, 'drive', { km: 1 });
      N.touched(c);
      N.refresh(c, '2026-05-06');
    } catch (e) {
      ok(false, 'broken save threw: ' + JSON.stringify(x)?.slice(0, 120) + ' ' + e.message);
      continue;
    }
    ok(Number.isFinite(c.state.cash) && Number.isFinite(c.state.fans) && Object.keys(c.state.cars).length === 2, 'broken: save harmed');
  }
  const spent = new Career({ ...base, nightly: { day: '2026-05-05', list: 'gone' } });
  ok(!N.refresh(spent, '2026-05-05') && N.refresh(spent, '2026-05-06'), 'a lost list waits for the next day');
}

// ---- economy: a week of full lists against the same time in the chapter's shortest event, repeated at gold (35% of it)
// Minutes a task takes are an estimate: easy 3, middling 4, hard 5.
const MINUTES = 3 + 4 + 5;
for (let ch = 1; ch <= 5; ch++) {
  const c = new Career(save(ch, some)),
    was = c.state.cash,
    fans = c.state.fans;
  for (let d = 0; d < 7; d++) {
    N.refresh(c, N.dayAt(START + d));
    c.state.nightly.list.forEach(q => fill(c, q));
  }
  const e = N.shortOf(ch),
    seconds = eventLength(e) / (PAR_KMH[e.cls || 'S'] / 3.6) + 25,
    runs = (7 * MINUTES * 60) / seconds,
    events = runs * 0.35 * e.reward.cash,
    mine = c.state.cash - was,
    f = c.state.fans - fans;
  console.log(`chapter ${ch}: a week of lists ¥${mine.toLocaleString('en-US')} and ${f} fans; ${Math.round(runs)} runs of ${e.id} ¥${Math.round(events).toLocaleString('en-US')} and ${Math.round(runs * 0.35 * e.reward.fans)} fans`);
  ok(mine < events && f < runs * 0.35 * e.reward.fans, 'economy chapter ' + ch);
}
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
