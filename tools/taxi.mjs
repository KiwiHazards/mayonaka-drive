// node tools/taxi.mjs : the night taxi's words, places, moods, money and save, in Node (exits with 1).
const T = await import('../js/taxi.js'),
  L = await import('../js/taxi-lines.js'),
  N = await import('../js/net.js'),
  F = await import('../js/finds.js'),
  S = await import('../js/stash.js'),
  G = await import('../js/garageroad.js'),
  { Career, EVENTS, SHOPS, TRAPS, eventLength } = await import('../js/career.js');
let bad = 0;
const ok = (c, what) => {
  if (!c && bad++ < 30) console.log('FAIL', what);
};

// ---- words. Two short lines on a phone: 76 characters (tools/page/taxi.js measures them on screen too)
const strangers = Object.values(L.STRANGERS).flat(),
  lines = [
    ...L.REGULARS.flatMap(r => r.rides.flatMap(q => q.slice(3, 6))),
    ...strangers,
    ...Object.values(L.PARTING).flat(2),
    ...Object.values(L.ASIDES).flat(),
  ];
for (const t of lines) ok(typeof t === 'string' && t.length > 0 && t.length <= 76 && !/[—–]/.test(t), 'line: ' + t);
ok(L.REGULARS.length === 8 && L.REGULARS.every(r => r.rides.length === 5), 'eight regulars of five rides');
ok(strangers.length >= 40 && new Set(strangers).size === strangers.length, 'forty strangers, none twice');
for (const r of L.REGULARS) ok(r.rides[4][4] !== r.rides[4][5], r.id + ': two endings');
for (const m of T.MOOD_IDS) ok(L.STRANGERS[m]?.length >= 5 && L.PARTING[m]?.every(l => l.length >= 3), m + ': words');

// ---- places: clear of everything else at the kerb, and every trip asked for can be driven
const others = [
  ...[...EVENTS, ...SHOPS, ...TRAPS].map(o => ({ road: o.road || N.RING[o.di], s: o.s })),
  ...F.FINDS.map(f => f.place),
  ...Object.values(S.HOT).map(f => f.place),
  G.DOOR, // the mouth of the parking garage
];
ok(Object.values(S.HOT).every(f => f.place), 'the hidden parts were counted');
for (const p of T.PLACES) {
  const R = N.ROAD[p.road];
  ok(R && p.s > R.from + 40 && p.s < R.to - 40, p.id + ': on its road');
  if (R.gated) ok(p.s > N.TUN + 30 && p.s < R.len - N.TUN - 30, p.id + ': in the open');
  for (const o of others) if (o.road === p.road) ok(Math.abs(o.s - p.s) >= 30, `${p.id}: ${Math.abs(o.s - p.s)} m from a marker`);
  for (const c of R.cross) ok(Math.abs(c.s - p.s) >= 30, p.id + ': at a crossing');
  // and clear of the slip roads: the lane beside the expressway, and the crossing a street's one leaves from
  for (const X of N.RAMPS)
    ok(X.ring !== p.road || p.s < Math.min(X.z0, X.n) - 30 || p.s > Math.max(X.z0, X.n) + 30, `${p.id}: beside ${X.id}`);
}
const way = (a, b) => N.route({ road: T.PLACE[a].road, s: T.PLACE[a].s }, { road: T.PLACE[b].road, s: T.PLACE[b].s });
let pairs = 0,
  longest = 0;
for (const a of T.PLACES)
  for (const b of T.PLACES)
    if (a !== b) {
      const r = way(a.id, b.id);
      ok(r && r.len > 0 && r.len < 9000, `no way from ${a.id} to ${b.id}`);
      longest = Math.max(longest, r?.len || 0);
      pairs++;
    }
const rides = [];
for (const r of L.REGULARS)
  r.rides.forEach(([mood, from, to, , , , via], n) => {
    ok(T.MOODS[mood] && T.PLACE[from] && T.PLACE[to] && from !== to, `${r.id} ${n}: ${mood} ${from} ${to}`);
    ok((mood === 'sad') === !!via && (!via || (T.PLACE[via] && via !== from && via !== to)), `${r.id} ${n}: by way of ${via}`);
    if (!T.PLACE[from] || !T.PLACE[to]) return;
    const legs = via ? [way(from, via), way(via, to)] : [way(from, to)],
      len = legs.reduce((a, l) => a + l.len, 0);
    ok(len > 300 && len < 3600, `${r.id} ${n}: ${len | 0} m`);
    rides.push({ reg: r.id, n, mood, from, to, via, len, turns: legs.reduce((a, l) => a + l.turns.length, 0) });
  });
// the same trips with the slip roads open, as they are in free roam
N.streets.ramps = true;
let over = 0;
for (const a of T.PLACES)
  for (const b of T.PLACES)
    if (a !== b) {
      const r = way(a.id, b.id);
      ok(r && r.len > 0 && r.len < 9000, `no way from ${a.id} to ${b.id} with the slip roads`);
      if (r?.turns.some(t => t.kind === 'exit')) over++;
    }
// no two places are nearer over a slip road; somebody who strays on to the expressway in a ride is led back over one
for (const road of ['shinjuku', 'bay'])
  for (const s of [350, 900, 1700])
    for (const p of T.PLACES) {
      const r = N.route({ road, s, dir: 1 }, { road: p.road, s: p.s });
      ok(r && r.len < 12000, `no way from ${road} ${s} to ${p.id}`);
      if (r?.turns.some(t => t.kind === 'exit')) over++;
    }
ok(over > 0, 'no way back goes over a slip road');
console.log(`${over} ways back from the expressways go over a slip road`);
N.streets.ramps = false;
for (const m of T.MOOD_IDS) ok(rides.some(r => r.mood === m), 'no regular ride is ' + m);

// ---- every mood ends both ways, from what a drive measures
const drive = (ride, secs, car) => {
  for (let t = 0; t < secs; t += 0.1) T.measure(ride, 0.1, { v: 0, lat: 0, long: 0, deg: 0, ...car });
  return ride;
};
const GOOD = {
    hurry: r => drive(r, r.target * 0.9, { v: r.len / r.target / 0.9 }),
    thrill: r => {
      drive(r, r.len / 30, { v: 30 });
      for (let i = 0; i < 3 + r.len / 400; i++) T.nearMiss(r);
      drive(r, 4, { v: 20, deg: 25 });
      return r;
    },
    sleepy: r => drive(r, r.len / 14, { v: 14, lat: 0.2, long: 0.1 }),
    sad: r => {
      drive(r, r.len / 16, { v: 16, lat: 0.3 });
      r.m.via = 1;
      return r;
    },
    lost: r => drive(r, r.len / 15, { v: 15 }),
    tail: r => {
      drive(r, r.len / 28, { v: 28 });
      r.m.shaken = 1;
      return r;
    },
  },
  BAD = {
    hurry: r => drive(r, r.target * 1.3, { v: r.len / r.target / 1.3 }),
    thrill: r => drive(r, r.len / 12, { v: 12 }),
    sleepy: r => drive(r, r.len / 20, { v: 20, lat: 1.2, long: 0.6 }),
    sad: r => drive(r, r.len / 34, { v: 34 }),
    lost: r => drive(r, (r.len * 2) / 15, { v: 15 }),
    tail: r => drive(r, r.len / 15, { v: 15 }),
  };
for (const mood of T.MOOD_IDS)
  for (const len of [500, 1500, 3000])
    for (const comfort of ['soft', 'plain', 'hard']) {
      const make = () => T.newRide({ mood, len, turns: 3, comfort, via: mood === 'sad' ? 'bench' : null }),
        good = T.judge(GOOD[mood](make())),
        poor = T.judge(BAD[mood](make()));
      ok(good.good, `${mood} ${len} ${comfort}: a good drive fails on ${good.why}`);
      ok(!poor.good, `${mood} ${len} ${comfort}: a poor drive passes`);
    }
// knocks: a rub is free, a scrape is one
const k = T.newRide({ mood: 'sleepy', len: 500 });
ok(!T.knock(k, 1) && T.knock(k, 3) && !T.knock(k, 3) && k.m.hits === 1, 'knocks');
ok(!T.judge(k).good, 'a knock wakes them');
ok(T.comfortOf('royale') === 'soft' && T.comfortOf('gekko') === 'hard' && T.comfortOf('tsubame') === 'plain', 'comfort of the cars');
ok(T.comfortOf('tsubame', { suspension: 3 }) === 'hard' && T.comfortOf('royale', {}, { springF: 140, springR: 140 }) === 'hard', 'race setups');

// ---- the stories: both endings for each regular, and the books
for (const r of L.REGULARS)
  for (const happy of [true, false]) {
    const c = new Career({ cash: 100, cars: { momo: {} }, current: 'momo' });
    let cash = 100,
      last;
    r.rides.forEach(([mood, , , , , , via], n) => {
      const ride = T.newRide({ mood, len: 900, turns: 2, reg: r.id, n, via });
      (happy ? GOOD : BAD)[mood](ride);
      last = T.settle(c, ride, 2);
      cash += last.cash;
      ok(last.ending === (n === 4 ? happy : null), `${r.id} ride ${n}: ending ${last.ending}`);
    });
    ok(c.state.cash === cash && c.state.taxi.n === 5 && c.state.taxi.good === (happy ? 5 : 0), r.id + ': the books');
    ok(T.ending(c.state, r.id) === happy, r.id + ': remembered');
    ok(JSON.stringify(new Career(JSON.stringify(c.toJSON())).state.taxi) === JSON.stringify(c.state.taxi), r.id + ': kept over a reload');
  }

// ---- saves: nothing until there is something, and a broken one costs nothing else
ok(!('taxi' in new Career().state), 'a new save has no taxi field');
for (const taxi of [null, 7, 'x', [], {}, { n: 0 }, { n: -3 }, { n: 'many' }, { n: 2, reg: 'x' }, { n: 2, reg: { tanabe: 'x', nobody: [1, 1] } }, { n: 2, good: 99, earned: -1, reg: { tanabe: [99, 99], fumi: [2, 7], hina: [null, null] } }]) {
  const c = new Career({ cash: 500, cars: { momo: {} }, current: 'momo', taxi }),
    t = c.state.taxi;
  ok(c.state.cash === 500 && c.owns('momo'), 'broken ' + JSON.stringify(taxi));
  if (!t) continue;
  ok(t.n > 0 && t.good <= t.n && t.earned >= 0, 'range ' + JSON.stringify(t));
  for (const [id, [n, g]] of Object.entries(t.reg)) ok(L.REGULARS.some(r => r.id === id) && n >= 1 && n <= 5 && g <= n, 'range ' + id);
}

// ---- an hour of taxi against an hour of events in the same chapter
// The taxi at its very best: every ride pleased, a soft car, never slower than 100 km/h, the next passenger as soon as the
// game allows one (40 s) and no searching. Events at their least: won before, so paying 35%, at the slow PAR pace, 20 s between.
const taxiHour = ch => {
  let best = 0;
  for (let len = 450; len <= 3600; len += 50)
    for (const mood of T.MOOD_IDS) {
      const p = T.pay({ mood, len, comfort: 'soft' }, true, ch);
      best = Math.max(best, ((p.fare + p.tip) * 3600) / (len / 28 + 40 + 5));
    }
  return best;
};
const eventHour = ch => {
  const c = new Career({ cars: { tsubame: {} }, current: 'tsubame' }),
    list = EVENTS.filter(e => e.chapter === ch && !e.beside && !e.late && !e.limit);
  let cash = 0,
    secs = 0;
  for (const e of list) {
    const len = eventLength(e),
      par = c.par(e, e.cls || 'C');
    if (!(len > 0 && par > 0)) continue;
    cash += e.reward.cash * 0.35;
    secs += par * 1.2 + 20;
  }
  return (cash * 3600) / secs;
};
const money = [2, 3, 4, 5].map(ch => ({ ch, taxi: Math.round(taxiHour(ch) / 1e5) / 10, events: Math.round(eventHour(ch) / 1e5) / 10 }));
for (const m of money) ok(m.taxi < m.events, `chapter ${m.ch}: taxi ${m.taxi}M an hour, events ${m.events}M`);
console.log('millions of yen an hour', money.map(m => `ch${m.ch}: taxi ${m.taxi}, events again ${m.events}`).join('; '));
console.log(`${lines.length} lines, longest ${Math.max(...lines.map(t => t.length))}; ${T.PLACES.length} places, ${pairs} trips, longest ${longest | 0} m; ${rides.length} regular rides`);
console.log(bad ? `${bad} failures` : 'taxi: all well');
process.exit(bad ? 1 : 0);
