// node tools/fanclub.mjs : the fan club in Node. Levels, places 30 m from everything else, groups by night, requests,
// sponsors, broken and old saves, nothing paid twice (exits with 1). In the game: tools/page/fanclub.js.
const C = await import('../js/fanclub.js'),
  N = await import('../js/net.js'),
  F = await import('../js/finds.js'),
  S = await import('../js/stash.js'),
  T = await import('../js/taxi.js'),
  L = await import('../js/legend.js'),
  G = await import('../js/garageroad.js'),
  K = await import('../js/cats.js'),
  W = await import('../js/wanted.js'),
  Z = await import('../js/zones.js'),
  H = await import('../js/hideouts.js'),
  U = await import('../js/fuel.js'),
  Q = await import('../js/districts/quarters/shoplots.js'),
  { Career, EVENTS, SHOPS, TRAPS } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js');
let bad = 0;
const ok = (c, what) => {
  if (!c && bad++ < 30) console.log('FAIL', what);
};
const json = c => JSON.parse(JSON.stringify(c));

// ---------------------------------------------------------------- levels
ok(C.TOP === 7 && C.LEVELS[0].from === 1000 && C.LEVELS[6].from === 250000, 'seven levels from 1,000 to 250,000');
for (const [i, l] of C.LEVELS.entries()) {
  ok(C.levelOf(l.from) === i + 1 && C.levelOf(l.from - 1) === i, 'level ' + (i + 1));
  ok(l.name && l.jp && l.brings && (!i || (l.from > C.LEVELS[i - 1].from && l.spots >= C.LEVELS[i - 1].spots)), 'each brings more');
}
ok(C.news({ fans: 999 }) === 0, 'nothing under 1,000');
const old = { fans: 70000 };
ok(C.news(old) === 5 && C.told(old) === 5 && C.told(old) === 0 && old.fanclub.seen === 5, 'an old save is told once');

// ---------------------------------------------------------------- places
const others = [
  ...[...EVENTS, ...SHOPS, ...TRAPS].map(o => ({ road: o.road || N.RING[o.di], s: o.s, what: o.id })),
  ...[...F.FINDS, ...S.HOT].map(f => ({ ...f.place, what: f.id })),
  ...T.PLACES.map(p => ({ road: p.road, s: p.s, what: p.id })),
  ...K.CATS.map(c => ({ road: c.road, s: c.s, what: 'cat ' + c.id })),
  ...W.BOXES.map(b => ({ road: b.road, s: b.s, what: b.id })),
  { road: L.HOME.road, s: L.HOME.s, what: 'the shutter' },
  { road: G.DOOR.road, s: G.DOOR.s, what: 'the garage door' },
  { road: 'roppongi', s: 1585, what: 'the school' },
  ...Z.ZONES.flatMap(z => {
    const road = z.road || N.RING[z.di];
    return [
      { road, s: z.s0, what: z.id },
      { road: z.to || road, s: z.s1, what: z.id + ' end' },
    ];
  }),
  ...U.STATIONS.map(p => ({ road: p.road, s: p.s, half: p.L, what: p.id })),
  ...H.PLACES.map(p => ({ road: p.road, s: p.s, half: H.LONG, what: p.id })),
  ...H.THINGS.map(p => ({ road: p.road, s: p.s, half: p.len / 2, what: p.id })),
].filter(o => N.ROAD[o.road] && o.s != null);
ok(C.SPOTS.length >= 12 && new Set(C.SPOTS.map(p => p.id)).size === C.SPOTS.length, 'twelve places or more');
ok(new Set(C.SPOTS.map(p => p.name)).size === C.SPOTS.length, 'names all differ');
/** What is wrong with a place, and the nearest thing to it */
function judge(p) {
  const wrong = [],
    ok = (c, what) => c || wrong.push(what);
  let closest = 1e9;
  const R = N.ROAD[p.road];
  ok(R.di === 0 || R.di === 3, p.id + ': on the ring or downtown');
  ok(p.s > R.from + 10 && p.s < R.to - 10, p.id + ': off its road');
  if (R.gated && !R.path.open) ok(p.s > N.TUN && p.s < R.len - N.TUN, p.id + ': in a tunnel');
  for (const o of others) {
    let d = null;
    if (o.road === p.road) d = Math.abs(o.s - p.s) - (o.half || 0);
    else if (N.ROAD[o.road].di === 3 && R.di === 3) {
      const a = N.plan(p.road, p.s, p.lat),
        b = N.plan(o.road, o.s);
      d = Math.hypot(a.x - b.x, a.y - b.y) - (o.half || 0);
    }
    if (d == null) continue;
    closest = Math.min(closest, d);
    ok(d >= 30, `${p.id}: ${d.toFixed(0)} m from ${o.what}`);
  }
  for (const x of R.cross) ok(Math.abs(x.s - p.s) >= 25, p.id + ': at a crossing');
  for (const X of N.RAMPS)
    ok(X.ring !== p.road || p.s < Math.min(X.z0, X.n) - 30 || p.s > Math.max(X.z0, X.n) + 30, p.id + ': beside ' + X.id);
  ok(!Q.shopFront(p.road, p.s, Math.sign(p.lat), 6), p.id + ': in front of a shop');
  for (const q of C.SPOTS) if (q.id !== p.id && q.road === p.road) ok(Math.abs(q.s - p.s) >= 60, p.id + ': beside ' + q.id);
  return { wrong, closest };
}
let closest = 1e9;
for (const p of C.SPOTS) {
  const j = judge(p);
  closest = Math.min(closest, j.closest);
  for (const w of j.wrong) ok(false, w);
}
// ROOM=1 : the other places along its road where each could stand, for tools/page/fanclub.js PART=clear
if (process.env.ROOM)
  console.log(
    'CAND=' +
      JSON.stringify(
        Object.fromEntries(
          C.SPOTS.map(p => {
            const out = [];
            for (let s = 30; s < N.ROAD[p.road].len - 30; s += 3)
              for (const side of [-1, 1]) if (!judge({ ...p, s, lat: side * 8.75 }).wrong.length) out.push([s, side]);
            return [p.id, out.sort((a, b) => Math.abs(a[0] - p.s) - Math.abs(b[0] - p.s))];
          }),
        ),
      ),
  );

// ---------------------------------------------------------------- groups and greeting
for (let lv = 1; lv <= 7; lv++)
  for (const day of ['2027-01-01', '2027-03-09', '2028-12-31']) {
    const g = C.groupsOf(day, lv);
    ok(g.length === C.LEVELS[lv - 1].spots && new Set(g.map(x => x.spot.id)).size === g.length, 'groups at level ' + lv);
    ok(
      g.every(x => x.size >= 3 && x.size <= C.LEVELS[lv - 1].size),
      'three to six',
    );
    ok(JSON.stringify(g) === JSON.stringify(C.groupsOf(day, lv)), 'the same date, the same places');
  }
const without = C.groupsOf('2027-01-01', 2),
  away = C.SPOTS.find(p => !without.some(g => g.spot === p));
ok(C.groupsOf('2027-01-01', 2, away.id).some(g => g.spot === away), 'whoever asked is there');
{
  const s = { fans: 20000 };
  const a = C.greet(s, '2027-01-01', 'nogi', 'horn');
  ok(a === C.cheerPay(3, 'horn') && s.fans === 20000 + a, 'a group cheers');
  ok(C.greet(s, '2027-01-01', 'nogi', 'slide') === 0, 'once a night');
  ok(C.greet(s, '2027-01-02', 'nogi', 'slide') === C.cheerPay(3, 'slide'), 'again the next night');
  ok(C.greet({ fans: 10 }, '2027-01-01', 'nogi', 'horn') === 0 && C.greet(s, '2027-01-02', 'nobody', 'horn') === 0, 'none');
}

// ---------------------------------------------------------------- requests
const P = { chapter: 3, groups: ['new', 'used'] },
  seen = new Set();
{
  const s = { fans: 6000, cash: 0 };
  let day = 1,
    paid = 0;
  for (let i = 0; i < 400; i++) {
    const d = '2027-02-' + String(day).padStart(2, '0'),
      q = C.ask(s, d, { ...P, chapter: 1 + (i % 5) });
    ok(q && C.asks(q) && C.needs(q) && typeof C.progress(q) === 'string', 'somebody asks');
    ok(C.ask(s, d, P) === null, 'one at a time');
    seen.add(q.k);
    // the deed that answers it
    const car = q.k === 'group' ? { new: 'tsubame', used: 'shirakaba', import: 'tempesta' }[q.g] : null;
    const deed = {
      drift: ['pass', { at: q.at, how: 'slide', slow: 20, kmh: 90 }],
      photo: ['pass', { at: q.at, slow: 8, kmh: 30 }],
      fast: ['pass', { at: q.at, slow: 30, kmh: q.t + 1 }],
      slide: ['slide', { points: q.t }],
      near: ['near', { count: q.t }],
      chain: ['chain', { points: q.t }],
      clean: ['drive', { km: q.t }],
      event: ['finish', { medal: 'bronze', clean: true, car: 'tsubame' }],
      group: ['finish', { medal: 'gold', car }],
      battle: ['battle', {}],
    }[q.k];
    ok(C.note(s, 'pass', { at: 'nowhere', slow: 0, kmh: 0 }) === null, 'nothing for nothing');
    const was = { cash: s.cash, fans: s.fans },
      lv = C.levelOf(s.fans),
      got = C.note(s, deed[0], deed[1]);
    ok(got && s.cash === was.cash + got.cash && s.fans === was.fans + got.fans, q.k + ' is paid: ' + JSON.stringify(q));
    ok(JSON.stringify(got) === JSON.stringify(C.requestPay(q.c, lv)), 'the sum shown is the sum paid');
    ok(C.note(s, deed[0], deed[1]) === null, 'paid once');
    ok(C.ask(s, d, P) === null, 'a rest first');
    paid += got.cash;
    if (i % 2) C.rest(s, C.REST + 1);
    else {
      day = (day % 27) + 1;
      C.night(s, '2027-02-' + String(day).padStart(2, '0'));
    }
    const again = new Career({ ...plain(), fans: s.fans, fanclub: json(s.fanclub) });
    ok(JSON.stringify(again.state.fanclub) === JSON.stringify(s.fanclub), 'save and load');
    ok(reads(again.toJSON()), 'reads');
  }
  ok(s.cash === paid, 'money');
}
ok(seen.size === C.KIND_IDS.length && seen.size >= 8, 'every kind comes: ' + [...seen]);
ok(C.ask({ fans: 4000 }, '2027-01-01', P) === null, 'not under level two');
for (let i = 0; i < 40; i++) {
  const q = C.ask({ fans: 6000, fanclub: { done: i } }, '2027-01-01', { chapter: 1, groups: [] });
  ok(q.k !== 'battle' && q.k !== 'group', 'nothing this player cannot do');
}
{
  const s = { fans: 6000, cash: 0, fanclub: { req: { k: 'clean', c: 1, t: 3 } } };
  C.note(s, 'drive', { km: 2 });
  C.touched(s);
  ok(s.fanclub.req.n === 1, 'a knock takes one km');
  C.touched(s);
  ok(!('n' in s.fanclub.req) && C.note(s, 'drive', { km: 2 }) === null && C.note(s, 'drive', { km: 1 }), 'down to nothing, and it goes on');
}

// ---------------------------------------------------------------- sponsors
ok(C.FIRMS.length === 3 && C.FIRMS.every(x => x.cash % 10000 === 0), 'three firms, fixed sums');
ok(!C.sign({ fans: 29999 }, 'stardust'), 'not under level four');
for (const F of C.FIRMS) {
  const s = { fans: 30000, cash: 0 };
  ok(C.sign(s, F.id) && !C.sign(s, F.id) && !C.sign(s, C.FIRMS.find(x => x !== F).id), 'one at a time');
  ok(C.worked(s, { ev: 'a', medal: null, clean: true }) === null, 'no medal, no count');
  if (F.clean) ok(C.worked(s, { ev: 'a', medal: 'gold', clean: false }) === null, 'clean only');
  if (F.gold) ok(C.worked(s, { ev: 'a', medal: 'silver', clean: true }) === null, 'gold only');
  for (let i = 0; i < F.need; i++) {
    const got = C.worked(s, { ev: 'e' + i, medal: 'gold', clean: true });
    ok(i < F.need - 1 ? got === true : got === F, F.id + ' counts');
    if (i < F.need - 1) ok(C.worked(s, { ev: 'e' + i, medal: 'gold', clean: true }) === null, 'the same event once');
    const again = new Career({ ...plain(), fans: s.fans, fanclub: json(s.fanclub) });
    ok(JSON.stringify(again.state.fanclub) === JSON.stringify(s.fanclub) && reads(again.toJSON()), 'save and load');
  }
  ok(s.cash === F.cash && s.fans === 30000 + F.fans && C.kept(s, F.id), 'paid once, the fixed sum');
  ok(!C.sign(s, F.id) && C.worked(s, { ev: 'z', medal: 'gold', clean: true }) === null, 'and never again');
}

// ---------------------------------------------------------------- the token counter
{
  const proto = await import('../js/proto.js');
  ok(C.LIMITS.slice(1).join() === '0,1,2,3,5,8,12', 'the limits by level');
  ok([0, 1, 2, 3].map(C.tokenPrice).join() === '4000000,5000000,6300000,7800000', 'prices ' + [0, 1, 2, 3].map(C.tokenPrice));
  ok(!C.buyToken({ fans: 4000, cash: 1e9, done: {} }, '2027-01-02').ok, 'shut under level two');
  ok(!C.buyToken({ fans: 6000, cash: 3999999, done: {} }, '2027-01-02').ok, 'not enough money');
  const c = new Career({ ...plain(), fans: 30000, cash: 1e9 }),
    s = c.state,
    had = proto.tokens(s);
  let spent = 0;
  for (let i = 0; i < 3; i++) {
    const got = C.buyToken(s, '2027-01-02');
    ok(got.ok && got.price === C.tokenPrice(i), 'bought ' + i);
    spent += got.price || 0;
  }
  ok(!C.buyToken(s, '2027-01-02').ok && s.cash === 1e9 - spent && proto.tokens(s) === had + 3, 'three at level four, then sold out');
  ok(!C.buyToken(s, '2027-01-01').ok && C.counter(s, '2026-12-01').left === 0, 'a clock put back gives nothing');
  const again = new Career(json(s));
  ok(proto.tokens(again.state) === had + 3 && !C.buyToken(again.state, '2027-01-02').ok, 'the same after a load');
  ok(reads(again.toJSON()), 'reads');
  ok(C.buyToken(again.state, '2027-01-03').ok && again.state.fanclub.shop.n === 1, 'the next night');
}

// ---------------------------------------------------------------- saves
function plain() {
  return { cash: 5, fans: 0, cars: { tsubame: { parts: {} } }, current: 'tsubame', done: {} };
}
ok(!('fanclub' in new Career(plain()).toJSON()), 'an old save gains nothing');
ok(!('fanclub' in new Career({ ...plain(), fans: 90000 }).toJSON()), 'nor one with many fans');
for (const fanclub of [
  null,
  5,
  true,
  'x',
  [],
  {},
  { seen: 99, night: 'x', met: ['nogi'], req: { k: '__proto__', c: 1 }, done: -1, rest: 1e9, paid: ['__proto__'], deal: { id: 'constructor' } },
  { req: { k: 'drift', c: 2, at: 'nowhere' }, deal: { id: 'stardust', ev: 'abc' }, met: 7 },
  { req: { k: 'slide', c: 9, t: -1 } },
]) {
  let c;
  try {
    c = new Career({ ...plain(), fanclub });
  } catch (e) {
    ok(false, 'broken save: ' + e.message);
  }
  const f = c?.toJSON().fanclub;
  ok(c && c.state.cash === 5 && (!f || (f.deal && !f.req)), 'broken ' + JSON.stringify(fanclub) + ' ' + JSON.stringify(f));
}
ok(!reads({ ...plain(), fanclub: { seen: 2, later: 1 } }), 'a newer save is left alone');
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
