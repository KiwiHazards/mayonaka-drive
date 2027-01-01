// node tools/wanted.mjs [RUNS=300] [SEED=1] : bounty and the wanted board in Node. What a chase is worth from random
// reports, the levels and how many chases they take, every prize given exactly once, the board over chapters and months,
// who leaves a message, saves old and broken, `reads`, the police boxes against everything else at a kerb (exits with 1).
// In the game: tools/page/wanted.js.
const W = await import('../js/wanted.js'),
  C = await import('../js/chase.js'),
  M = await import('../js/messages.js'),
  L = await import('../js/livery.js'),
  N = await import('../js/net.js'),
  { STICKERS } = await import('../js/stickers.js'),
  { TOOLS } = await import('../js/toolbox.js'),
  { PAINTS } = await import('../js/fleet.js').catch(() => ({ PAINTS: null })),
  { Career, RIVALS, CAR_STATS, EVENTS, SHOPS, TRAPS } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js'),
  { keeps } = await import('../js/sync.js');
const arg = k => +(process.argv.find(a => a.startsWith(k + '='))?.split('=')[1] || 0),
  RUNS = arg('RUNS') || 300;
let seed = arg('SEED') || 1,
  checks = 0,
  bad = 0;
const ok = (c, what) => {
  checks++;
  if (!c && bad++ < 40) console.log('FAIL', what);
};
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  pick = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- what a chase is worth ----------
const report = (heat, t, out = 0, blocks = 0, spikes = 0) => ({ t, top: 180, out, blocks, spikes, cost: 0, heat });
const ordinary = () => report(pick(2, 3), pick(45, 120), rnd() < 0.2 ? 1 : 0, rnd() < 0.25 ? 1 : 0),
  keen = () => report(pick(3, 5), pick(90, 300), pick(0, 3), pick(0, 2), pick(0, 2));
for (let i = 0; i < 4000; i++) {
  const r = report(pick(1, 5), pick(0, 900), pick(0, 14), pick(0, 12), pick(0, 12)),
    b = W.bountyOf(r);
  ok(b > 0 && b % 1000 === 0 && b >= W.BASE[r.heat], 'a bounty in thousands, at least the heat is worth: ' + b);
  for (const k of ['t', 'out', 'blocks', 'spikes']) ok(W.bountyOf({ ...r, [k]: r[k] + 1 }) >= b, 'more ' + k + ' is never worth less');
  if (r.heat < 5) ok(W.bountyOf({ ...r, heat: r.heat + 1 }) > b, 'more heat is worth more');
  ok(W.bountyOf({ ...r, t: r.t + 10000 }) === W.bountyOf({ ...r, t: Math.max(r.t, W.LONG) }), 'after five minutes time counts no more');
}
ok(W.bountyOf(report(5, 300, 10, 8, 8)) === W.bountyOf(report(9, 1e9, 1e9, 1e9, 1e9)), 'nothing counts without end');
for (const r of [null, undefined, {}, { heat: 0, t: 500 }, { heat: -2 }, { heat: 'x', t: 60 }, { heat: NaN }]) ok(W.bountyOf(r) === 0, 'no bounty for ' + JSON.stringify(r));
ok(W.counts('away', false) && !W.counts('caught', false) && !W.counts('away', true) && !W.counts('end', false), 'only getting away in free roam counts');
// through the wire and the report of part A: caught gives nothing, away gives what the report says
{
  const wire = C.createWire(),
    state = { cash: 0, stats: { km: 3 } };
  let got;
  C.createReport(wire, (r, how) => (got = W.counts(how, false) ? W.bank(state, r, 24300, 3) : null));
  wire.begin(2);
  for (let i = 0; i < 600; i++) wire.frame(0.1, true, false, 2, false, 120);
  wire.finish('caught', 2, 20000);
  ok(got === null && !state.wanted, 'caught: no bounty, nothing in the save');
  wire.begin(2);
  for (let i = 0; i < 600; i++) wire.frame(0.1, true, false, i > 300 ? 3 : 2, false, 120);
  wire.tell('block', 'bay', 900, 0);
  wire.tell('through', true);
  wire.finish('away', 3, 70000);
  ok(got?.b === W.bountyOf(report(3, 60, 0, 1)) && state.wanted.total === got.b && state.wanted.n === 1, 'away: ' + JSON.stringify(got));
}

// ---------- levels ----------
ok(W.LEVELS.length === 10 && W.TOP === 10 && W.LEVELS.every((v, i) => v > (W.LEVELS[i - 1] || 0)), 'ten levels, each further than the last');
ok(W.levelOf(0) === 0 && W.levelOf(W.LEVELS[0] - 1) === 0 && W.levelOf(W.LEVELS[0]) === 1 && W.levelOf(1e12) === 10, 'levels from the total');
let most3 = 0,
  least3 = 99;
for (let i = 0; i < 3000; i++) {
  const s = {};
  W.bank(s, ordinary(), 24300, 2);
  ok(W.level(s) >= 1, 'one ordinary chase is level 1: ' + s.wanted.total);
  W.bank(s, ordinary(), 24300, 2);
  W.bank(s, ordinary(), 24300, 2);
  least3 = Math.min(least3, W.level(s));
  most3 = Math.max(most3, W.level(s));
  ok(W.level(s) >= 2, 'three ordinary chases are level 2: ' + s.wanted.total);
}
const toTop = make => {
  const s = {};
  let n = 0;
  while (W.level(s) < 10 && n < 1000) (W.bank(s, make(), 24300, 4), n++);
  return n;
};
const runs = (make, n = 200) => Array.from({ length: n }, () => toTop(make)).sort((a, b) => a - b),
  plain = runs(ordinary),
  hot = runs(keen);
ok(plain.at(-1) < 100, 'level 10 is no grind of a hundred, even with ordinary chases: ' + plain.at(-1));
ok(hot[0] >= 6 && hot.at(-1) <= 40, 'somebody who loves chases gets there in ' + hot[0] + ' to ' + hot.at(-1));
console.log(`levels: three ordinary chases give level ${least3} to ${most3}; level 10 after ${plain[0]} to ${plain.at(-1)} ordinary chases (heat 2 to 3), ${hot[0]} to ${hot.at(-1)} keen ones (heat 3 to 5)`);

// ---------- what the levels give ----------
ok(W.PRIZES.length === 10 && new Set(W.PRIZES.map(p => p.text)).size === 10, 'one prize a level, all different');
for (const p of W.PRIZES) ok(p.text.length <= 84 && !/[—–]/.test(p.text) && p.text === p.text.trim(), 'prize text: ' + p.text);
for (const kind of ['sticker', 'frame', 'paint', 'design']) ok(W.PRIZES.filter(p => p.kind === kind).length === 1 && W.levelFor(kind) >= 1, 'one ' + kind);
ok(W.levelFor('design') === 10 && W.levelFor('frame') === W.POSTER, 'the design is the last, the frame comes with the poster');
const before = JSON.stringify(TOOLS);
for (const id of ['jammer', 'pulse', 'decoy']) {
  ok(W.PRIZES.filter(p => p.kind === 'tool' && p.id === id).map(p => p.n).join() === '2,3', id + ' has a second and a third level');
  let last = 1;
  for (let lv = 0; lv <= 10; lv++) {
    const s = lv ? { wanted: { total: W.LEVELS[lv - 1], n: 1, best: [] } } : {},
      n = W.toolLevel(lv, id),
      t = W.toolOf(s, id);
    ok(n >= last && n <= 3 && n === 1 + W.PRIZES.slice(0, lv).filter(p => p.kind === 'tool' && p.id === id).length, `${id} at level ${lv}: ${n}`);
    ok(n === 1 ? t === TOOLS[id] : t !== TOOLS[id] && t.level === n && t.cool === TOOLS[id].cool && t.time >= TOOLS[id].time && t.range >= TOOLS[id].range, `${id} ${n} is no worse`);
    ok(W.toolNext(lv, id) === (W.PRIZES.findIndex((p, i) => i >= lv && p.kind === 'tool' && p.id === id) + 1 || 0), `${id}: the next step from ${lv}`);
    last = n;
  }
  ok(W.toolOf({ wanted: { total: 1e9 } }, id) === W.toolOf({ wanted: { total: 2e9 } }, id), 'a better tool is made once');
}
for (const id of ['spikes', 'block', 'lamp']) ok(W.toolOf({ wanted: { total: 1e9 } }, id) === TOOLS[id], 'the police tools stay as they are: ' + id);
ok(JSON.stringify(TOOLS) === before, 'TOOLS itself is untouched');
ok(STICKERS.filter(s => s.prize === 'wanted').length === 1 && STICKERS.find(s => s.prize === 'wanted').name === W.STICKER, 'the prize sticker is on the sheet once');
if (PAINTS) ok(PAINTS[W.PAINT].name === 'Getaway', 'the prize paint has its number');
ok(L.TWO[L.PATROL] === 'Patrol' && L.unpack(L.POLICE.d)?.two[0] === L.PATROL && L.prizeIn(L.POLICE.d) === 'design', 'the police design');
ok(L.PRESETS.every(p => L.prizeIn(p.d) === null), 'no ready-made design needs a wanted level');
// every prize exactly once over a whole career
for (let run = 0; run < RUNS; run++) {
  const c = new Career(null);
  c.pickStarter('tsubame');
  const seen = [];
  let month = 24300 + pick(0, 5),
    was = 0;
  for (let i = 0; i < 400 && W.level(c.state) < 10; i++) {
    if (rnd() < 0.05) month++;
    const r = rnd() < 0.5 ? ordinary() : keen(),
      more = c.perk('bounty'), // skills, your name and your crew may add to it
      got = c.bounty(r, month);
    ok(got.was === was && got.level >= was && got.prizes.length === got.level - was, 'levels in step');
    seen.push(...got.prizes);
    was = got.level;
    ok(got.b === (more ? Math.round((W.bountyOf(r) * (1 + more)) / 1000) * 1000 : W.bountyOf(r)) && got.total === c.state.wanted.total, 'the sum adds up');
    ok(c.state.wanted.best.length <= 5 && c.state.wanted.best.every((x, k, a) => !k || a[k - 1][0] >= x[0]), 'five best, in order');
    ok(got.place >= 1 && got.place <= 10, 'a place on the board');
  }
  ok(was === 10 && same(seen, W.PRIZES), `run ${run}: every prize once, in order (${seen.length})`);
  ok(c.bounty(keen(), month).prizes.length === 0, 'nothing more after the last');
}

// ---------- in the save: paint, frame, sticker, design ----------
{
  const at = lv => {
    const c = new Career(null);
    c.pickStarter('tsubame');
    if (lv) c.state.wanted = { total: W.LEVELS[lv - 1], n: 1, best: [[W.LEVELS[lv - 1], 60, 3, 0, 0]] };
    return c;
  };
  const sticker = L.pack({ ...L.blank(), st: [{ id: STICKERS.findIndex(s => s.prize === 'wanted'), view: 0, u: 122, v: 150, size: 3, turn: 0, flip: 0, col: 0 }] });
  ok(L.prizeIn(sticker) === 'sticker', 'the sticker is known in a design');
  for (let lv = 0; lv <= 10; lv++) {
    const c = at(lv),
      id = c.state.current;
    ok(c.setLook(id, { paint: W.PAINT }).ok && (c.state.cars[id].look.paint === W.PAINT) === lv >= 5, `the paint at level ${lv}`);
    ok((c.worn(id).frame === 2) === lv >= 3, `the frame at level ${lv}`);
    ok(c.wantedFrame().ok === lv >= 3 && c.worn(id).frame !== 2, 'and switched off');
    if (lv >= 3) ok(c.wantedFrame().ok && c.worn(id).frame === 2 && !('off' in c.state.wanted), 'and on again, nothing left in the save');
    ok(c.setDesign(id, sticker).ok === lv >= 1, `the sticker at level ${lv}`);
    ok(c.setDesign(id, L.POLICE.d).ok === lv >= 10, `the police design at level ${lv}`);
    ok(c.setDesign(id, L.PRESETS[0].d).ok, 'any other design at any level');
    const back = new Career(c.toJSON());
    ok(keeps(c.toJSON(), back.toJSON()) && keeps(back.toJSON(), c.toJSON()) && reads(c.toJSON()), `a save at level ${lv} comes back the same`);
  }
  // a car that wears the paint keeps it only with the level
  const c = at(5);
  c.setLook(c.state.current, { paint: W.PAINT });
  const save = c.toJSON();
  ok(new Career(save).state.cars[save.current].look.paint === W.PAINT, 'the paint stays on over a reload');
  delete save.wanted;
  ok(new Career(save).state.cars[save.current].look.paint !== W.PAINT, 'and is not to be had without the level');
}

// ---------- the board ----------
const months = Array.from({ length: 36 }, (_, i) => 24300 + i),
  shown = new Set();
for (const m of months) {
  let last = null;
  for (let ch = 1; ch <= 5; ch++) {
    const rows = W.others(m, ch);
    ok(rows.length === 9 && new Set(rows.map(r => r.id)).size === 9, 'nine others, all different');
    ok(rows.every((r, i) => !i || rows[i - 1].sum > r.sum), 'the best first: ' + rows.map(r => r.sum));
    for (const r of rows) {
      shown.add(r.id);
      ok(W.CAST.includes(r.id) && r.name === RIVALS[r.id].name && r.car === CAR_STATS[RIVALS[r.id].car].name && r.sum % 1000 === 0, 'a rival, their car, a round sum');
    }
    if (last) {
      ok(same(last.map(r => r.id), rows.map(r => r.id)), 'the same people in every chapter of a month');
      ok(rows.every((r, i) => r.sum > last[i].sum), 'sums rise as chapters pass');
    }
    last = rows;
  }
  ok(!same(W.others(m, 3), W.others(m + 1, 3)), 'another month, another board');
  ok(same(W.others(m, 3), W.others(m, 3)), 'the same month twice is the same board');
}
ok(shown.size === W.CAST.length && W.CAST.length === Object.keys(M.TEXT).length, 'everybody who leaves messages is on it some month: ' + shown.size);
ok(same(W.CAST, Object.keys(M.TEXT)), 'the cast is the people of js/messages.js, in their order');
{
  // an ordinary chase puts you over somebody in chapter 2; the top in chapter 5 takes a great one, and one can be had
  const low = Math.max(...months.map(m => W.others(m, 2).at(-1).sum)),
    high = Math.max(...months.map(m => W.others(m, 5)[0].sum));
  ok(low < W.bountyOf(report(2, 45)), 'the last place of chapter 2 falls to one chase at heat 2: ' + low);
  ok(high > W.bountyOf(report(4, 150, 1, 1, 1)) && high < W.bountyOf(report(5, 300, 4, 3, 4)), 'the first place of chapter 5 takes a great chase: ' + high);
  const s = {},
    empty = W.board(s, 24300, 3);
  ok(empty.length === 10 && empty[9].you && empty[9].sum === 0 && empty.every((r, i) => r.place === i + 1), 'no chase yet: you are the tenth');
  W.bank(s, report(5, 300, 4, 3, 4), 24300, 3);
  ok(W.board(s, 24300, 3)[0].you, 'a great chase is the first of the month');
  ok(W.board(s, 24301, 3)[9].you && W.topOf(s, 24301) === 0, 'next month the board is new');
  ok(W.board(s, 24300, 3).filter(r => r.you).length === 1, 'you are on it once');
}
// who leaves a message: the highest one you went past, each of them once
for (let run = 0; run < RUNS; run++) {
  const c = new Career(null);
  c.pickStarter('tsubame');
  c.state.stats.km = 40;
  const rang = [];
  let month = 24300 + run;
  for (let i = 0; i < 60; i++) {
    if (rnd() < 0.15) month++;
    const old = W.topOf(c.state, month),
      there = W.others(month, c.chapter()),
      r = rnd() < 0.5 ? ordinary() : keen(),
      got = c.bounty(r, month);
    if (got.passed) {
      const who = there.find(x => x.id === got.passed);
      ok(who.sum > old && who.sum < got.b, 'they were above you and are not now');
      ok(!rang.includes(got.passed), 'nobody rings twice: ' + got.passed);
      ok(!there.some(x => x.sum > who.sum && x.sum < got.b && !rang.includes(x.id)), 'it is the highest of those you passed');
      rang.push(got.passed);
      ok(c.state.mail.due.some(d => d.r === got.passed && d.k === 'board') || c.state.mail.box.some(x => x.r === got.passed && x.k === 'board'), 'their message is on its way');
    } else ok(!there.some(x => x.sum > old && x.sum < got.b && !rang.includes(x.id)), 'nobody to ring');
    ok(same(c.state.wanted.rang || [], rang), 'the save knows who has rung');
    // drive on, so that messages are left
    c.state.stats.km += 7;
    M.drove(c.state, 250);
    const m = M.deliver(c.state);
    if (m?.k === 'board') {
      ok(!m.o && same(M.lines(m), M.TEXT[m.r].board) && M.lines(m).length === 2, 'a board message: two lines, no rematch with it');
    }
  }
  if (run % 20 === 0) ok(reads(c.toJSON()), 'a save with messages from the board reads back');
}
for (const id of W.CAST) for (const line of M.TEXT[id].board) ok(line.length <= 80 && !/[—–]/.test(line) && /[.?!]$/.test(line) && !/\b(he|she|his|her)\b/i.test(line), `${id}: ${line}`);

// ---------- saves ----------
{
  const c = new Career(null);
  c.pickStarter('tsubame');
  ok(!('wanted' in c.toJSON()), 'a new save has no wanted');
  const old = { cash: 5000, fans: 3, cars: { momo: { look: { paint: 3 } } }, current: 'momo', stats: { km: 12 }, chase: { n: 3, t: 214, top: 248, out: 4, blocks: 2, spikes: 1, cost: 18460000, heat: 5 } },
    was = JSON.stringify(new Career(old).toJSON());
  ok(!('wanted' in JSON.parse(was)) && reads(JSON.parse(was)), 'a save from today loads without one, and whole');
  for (const broken of [1, 'x', [], {}, null, { total: 'much' }, { total: -5, best: 7 }, { total: 0, n: 4, best: [[0, 1, 1, 1, 1]] }, { best: [null, 3, 'x', []] }, { total: NaN, m: 24300, top: 5000, rang: ['riku'] }]) {
    let k;
    try {
      k = new Career({ ...old, wanted: broken });
    } catch (e) {
      ok(false, `a broken save threw: ${JSON.stringify(broken)} ${e.message}`);
      continue;
    }
    ok(JSON.stringify(k.toJSON()) === was, `broken ${JSON.stringify(broken)} is dropped and costs nothing`);
  }
  const messy = W.cleanWanted({ total: 123456.7, n: 2.9, best: [[50000.5, 61, 9, -1, 'x'], 'no', [90000, 70, 2, 1, 0], [0, 1, 1, 1, 1], [1, 1, 1, 1, 1], [2, 1, 1, 1, 1], [3, 1, 1, 1, 1], [4, 1, 1, 1, 1]], m: 24300.5, top: 99, rang: ['riku', 'nobody', 'riku', '__proto__', 'sayo'], off: 2, more: 1 });
  ok(same(messy, { total: 140006, n: 5, best: [[90000, 70, 2, 1, 0], [50000, 61, 5, 0, 0], [3, 1, 1, 1, 1], [2, 1, 1, 1, 1], [1, 1, 1, 1, 1]], rang: ['riku', 'sayo'] }), 'a messy one cleaned: ' + JSON.stringify(messy));
  const good = { total: 2340000, n: 9, best: [[640000, 212, 4, 2, 1], [410000, 150, 4, 0, 1], [220000, 95, 3, 0, 0]], m: 24311, top: 410000, rang: ['riku', 'nao'], off: 1 };
  ok(same(W.cleanWanted(good), good) && same(W.cleanWanted(W.cleanWanted(good)), good), 'a good one unchanged');
  const save = { ...JSON.parse(was), wanted: good },
    back = new Career(JSON.parse(JSON.stringify(save))).toJSON();
  ok(same(back.wanted, good) && reads(save), 'the save keeps it, and this copy of the game reads it');
  ok(Object.keys(back).indexOf('wanted') > Object.keys(back).indexOf('chase'), 'it stands after the chases, as in play');
  ok(!reads({ ...save, wanted: { ...good, best: [[640000, 212, 6, 2, 1]] } }), 'a save it would cut down is left alone');
  ok(!reads({ ...save, wanted: { ...good, rang: ['riku', 'somebody new'] } }), 'and one with a name it does not know');
  // random rubbish: never a throw, never less than a readable part held
  for (let i = 0; i < 3000; i++) {
    const junk = () => [0, -1, 1.5, 7e5, 1e12, NaN, 'x', null, [], {}, [3, 4]][pick(0, 10)],
      d = { total: junk(), n: junk(), best: rnd() < 0.5 ? junk() : Array.from({ length: pick(0, 7) }, () => (rnd() < 0.3 ? junk() : [pick(0, 9e5), pick(0, 500), pick(0, 7), pick(0, 5), pick(0, 5)])), m: junk(), top: junk(), rang: rnd() < 0.5 ? junk() : ['riku', junk(), 'emi'], off: junk() };
    let w;
    try {
      w = W.cleanWanted(d);
    } catch (e) {
      ok(false, 'cleanWanted threw on ' + JSON.stringify(d));
      continue;
    }
    if (!w) continue;
    ok(same(W.cleanWanted(w), w), 'clean twice is clean once: ' + JSON.stringify(w));
    ok(w.total >= w.best.reduce((a, r) => a + r[0], 0) && w.best.length <= 5 && W.levelOf(w.total) <= 10, 'it adds up: ' + JSON.stringify(w));
    ok(keeps(w, new Career({ ...old, wanted: w }).toJSON().wanted), 'and loads whole');
  }
}

// ---------- the police boxes: clear of everything else at a kerb ----------
{
  const K = await import('../js/cats.js'),
    F = await import('../js/finds.js'),
    S = await import('../js/stash.js'),
    T = await import('../js/taxi.js'),
    G = await import('../js/garageroad.js'),
    Lg = await import('../js/legend.js');
  const others = [
    ...[...EVENTS, ...SHOPS, ...TRAPS].map(o => ({ road: o.road || N.RING[o.di], s: o.s, what: o.id })),
    ...F.FINDS.map(f => ({ ...f.place, what: f.id })),
    ...S.HOT.map(f => ({ ...f.place, what: f.id })),
    ...T.PLACES.map(p => ({ road: p.road, s: p.s, what: p.id })),
    ...K.CATS.map(p => ({ road: p.road, s: p.s, what: p.id })),
    { road: G.DOOR.road, s: G.DOOR.s, what: 'the garage door' },
    { road: Lg.HOME.road, s: Lg.HOME.s, what: 'the shutter' },
  ].filter(o => N.ROAD[o.road] && Number.isFinite(o.s));
  let closest = 1e9;
  ok(W.BOXES.length === 2 && new Set(W.BOXES.map(b => b.id)).size === 2, 'two police boxes');
  for (const b of W.BOXES) {
    const R = N.ROAD[b.road];
    ok(R?.di === N.DOWN, `${b.id}: downtown`);
    ok(b.s > R.from + 40 && b.s < R.to - 40, `${b.id}: on its road`);
    for (const o of others)
      if (o.road === b.road) {
        closest = Math.min(closest, Math.abs(o.s - b.s));
        ok(Math.abs(o.s - b.s) >= 30, `${b.id}: ${Math.abs(o.s - b.s).toFixed(0)} m from ${o.what}`);
      } else if (N.ROAD[o.road].di === N.DOWN) {
        const p = N.plan(b.road, b.s, b.lat),
          q = N.plan(o.road, o.s);
        ok(Math.hypot(p.x - q.x, p.y - q.y) >= 30, `${b.id}: near ${o.what} round the corner`);
      }
    for (const x of R.cross) ok(Math.abs(x.s - b.s) >= 30, `${b.id}: at a crossing`);
    // on the pavement: its front and the board behind the rail, its back before the houses (1 m of floor each way, the roof 0.35 more)
    ok(Math.abs(b.lat) - 1.35 > N.WALL + 0.8 && Math.abs(b.lat) + 1.05 <= 12.2, `${b.id}: between the kerb and the houses`);
  }
  for (const a of W.BOXES) for (const b of W.BOXES) if (a !== b) ok(a.road !== b.road, 'one to a street');
  console.log(`police boxes: ${W.BOXES.map(b => `${N.ROAD[b.road].name} ${b.s}`).join(', ')}; the nearest other thing on their roads ${closest.toFixed(0)} m`);
}

// ---------- no chance: the same chases give the same save, and Math.random is never asked ----------
{
  const real = Math.random;
  let drew = 0;
  Math.random = () => (drew++, real());
  const twice = [0, 1].map(() => {
    const s = { stats: { km: 0 } };
    seed = 77;
    for (let i = 0; i < 300; i++) {
      W.bank(s, i % 3 ? ordinary() : keen(), 24300 + (i >> 5), 1 + (i % 5));
      W.board(s, 24300 + (i >> 5), 1 + (i % 5));
      W.cleanWanted(s.wanted);
      W.toolOf(s, 'decoy');
    }
    return JSON.stringify(s);
  });
  Math.random = real;
  ok(drew === 0, 'chance was drawn ' + drew + ' times');
  ok(twice[0] === twice[1], 'the same chases, the same save');
}
console.log(`${checks} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
