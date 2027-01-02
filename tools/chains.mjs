// node tools/chains.mjs : the skill chain's moves and multiplier (js/chains.js) and dares (js/dares.js): rules, pay, saves. Exits with 1.
const C = await import('../js/chains.js'),
  R = await import('../js/dares.js'),
  { Knocks, KNOCK } = await import('../js/clean.js'),
  { Career } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js');
let bad = 0;
const ok = (name, yes, got = '') => {
  if (!yes) bad++;
  console.log((yes ? 'ok    ' : 'WRONG ') + name, yes ? '' : got);
};
// ---------- the multiplier
let same = true;
for (let n = 0; n < 40; n++) same &&= C.multOf(n) === Math.min(6, 1 + n * 0.5);
ok('without variety (events, battles) the multiplier is what it was', same);
ok('one move over and over is worth what it was', C.multOf(3, 1) === 2.5 && C.multOf(30, 1) === 6);
ok('nine different moves reach 10, never more', C.multOf(30, 9) === 10 && C.multOf(99, 17) === 10 && C.multOf(30, 5) === 8);
ok('a move with two names is one move', C.bitOf('Near miss') === C.bitOf('Near miss, head-on') && C.bitOf('Near miss') > 0 && !C.bitOf('nothing'));
ok('steps', [0, 999, 1000, 4000, 12000, 30000, 80000, 1e9].map(C.tierOf).join() === '0,0,1,2,3,4,5,5' && C.tierOf(NaN) === 0);
// ---------- the moves
const got = [],
  tell = (n, p, once) => got.push([n, p, once]),
  dt = 1 / 60,
  calm = { v: 40, deg: 0, room: 4, draft: 0, road: 'a', grid: false, train: null },
  run = (m, sec, q = {}) => {
    for (let t = 0; t < sec - 1e-9; t += dt) m.step(dt, { ...calm, ...q });
  },
  names = f => {
    got.length = 0;
    const m = new C.Moves(tell);
    f(m);
    return got.filter(g => g[2]).map(g => g[0]).join();
  };
const is = (name, f, want) => {
  const g = names(f);
  ok(name, g === want, g);
};
is('two cars either side within 0.6 s', m => (m.pass(1, 0.8, false, true), run(m, 0.3), m.pass(-1, 0.8, false, true)), 'Between two cars');
is('the same side twice is no gap', m => (m.pass(1, 0.8, false, true), run(m, 0.3), m.pass(1, 0.8, false, true)), '');
is('too long between them', m => (m.pass(1, 0.8, false, true), run(m, 0.8), m.pass(-1, 0.8, false, true)), '');
is('very close', m => m.pass(1, 0.2, true, true), 'By a whisker');
is('left, right, left', m => [1, -1, 1].forEach(s => (m.pass(s, 1.6, false, false), run(m, 1.5))), 'Weave');
is('six cars are two weaves', m => [1, -1, 1, -1, 1, -1].forEach(s => (m.pass(s, 1.6, false, false), run(m, 1.5))), 'Weave,Weave');
is('oncoming cars are no weave', m => [1, -1, 1].forEach(s => (m.pass(s, 1.6, true, false), run(m, 1.5))), '');
is('a touch ends a weave', m => [1, -1, 1].forEach(s => (m.pass(s, 1.6, false, false), m.touched(), run(m, 1.5))), '');
is('out of the slipstream and past', m => (run(m, 1.2, { draft: 0.6 }), run(m, 1), m.pass(1, 1.4, false, false), run(m, 1), m.pass(1, 1.4, false, false)), 'Slingshot');
is('a moment behind somebody is none', m => (run(m, 0.5, { draft: 0.6 }), run(m, 1), m.pass(1, 1.4, false, false)), '');
is('a slide round a corner, once', m => (run(m, 1, { deg: 25, grid: true }), run(m, 1, { deg: 25, grid: true, road: 'b' }), run(m, 0.3, { deg: 25, grid: true }), run(m, 1, { deg: 25, grid: true, road: 'b' })), 'Slide round the corner');
is('a new road in a tunnel is no corner', m => (run(m, 1, { deg: 25 }), run(m, 1, { deg: 25, road: 'b' })), '');
is('round a corner on its wheels', m => (run(m, 1, { grid: true }), run(m, 2, { grid: true, road: 'b' })), '');
is('a crest', m => (m.flew(0.2), m.flew(0.6)), 'Airtime');
is('two clean kilometres', m => run(m, 51), 'Clean kilometre,Clean kilometre');
is('not after a touch or slowly', m => (run(m, 20), m.touched(), run(m, 20), run(m, 60, { v: 20 })), '');
is('past the train', m => (run(m, 1, { train: -20 }), run(m, 1, { train: 5 }), run(m, 1, { train: 20 }), run(m, 1, { train: -10 }), run(m, 1, { train: 20 })), 'Past the train');
is('ahead of it from the start', m => run(m, 3, { train: 20 }), '');
// ---------- spins and whips (js/tricks.js), with a real car on a wide road and keys that are on or off
const { Body } = await import('../js/drive.js'),
  { specOf } = await import('../js/career.js'),
  { HULL } = await import('../js/crash.js');
const back = b => Math.max(-1, Math.min(1, -b.psi * 3)),
  thrown = (car, v, f, sec = 9) => {
    const [length, width, off] = HULL[car],
      b = new Body(specOf(car, {}));
    b.set(b.spec, width, length);
    b.off = off;
    b.place(0, 0, v, 0);
    const mem = {};
    return names(m => {
      for (let t = 0; t < sec; t += dt) {
        const i = { steer: 0, gas: 0, brake: 0, nos: 0, hand: 0, ...f(t, b, mem) };
        b.step(dt, i, { curve: () => 0, half: 60, wet: 0, draft: 0, manual: false, slope: 0 });
        m.step(dt, { ...calm, v: b.speed, car: b, gas: i.gas, hand: i.hand });
      }
    }).split(',');
  },
  tricks = {
    'Tail whip': [22, t => (t < 0.45 ? { steer: 1, hand: 1, gas: 1 } : t < 0.8 ? { steer: -1, gas: 1 } : { steer: 0, gas: 1 })],
    'Spinout save': [24, (t, b) => (t < 0.7 ? { steer: 1, hand: 1 } : { steer: Math.abs(b.beta) > 0.25 ? -1 : back(b), gas: 1 })],
    'Handbrake turn': [22, t => (t < 1.3 ? { steer: 1, hand: 1 } : { gas: 1 })],
    360: [24, t => (t < 2.7 ? { steer: 1, hand: 1 } : { gas: 1 })],
    720: [30, t => (t < 5.4 ? { steer: 1, hand: 1, gas: 1 } : { gas: 1 })],
    Donut: [4, t => (t < 1 ? { steer: 1, hand: 1, gas: 1 } : { steer: 1, gas: 1 })],
    'J-turn': [0, t => (t < 4 ? { brake: 1 } : t < 5.3 ? { steer: 1, hand: 1 } : { gas: 1 })],
    Fishtail: [
      18,
      (t, b, m) => {
        m.side ||= 1;
        if (b.beta * -57.3 * m.side > 18) ((m.side = -m.side), (m.n = (m.n || 0) + 1));
        return m.n > 3 ? { steer: back(b), gas: 1 } : { steer: m.side, hand: Math.abs(b.beta) < 0.15 ? 1 : 0, gas: 1 };
      },
    ],
  };
for (const [name, [v, f]] of Object.entries(tricks)) {
  const all = ['kagero', 'tsubame', 'royale'].map(c => thrown(c, v, f));
  ok('a ' + name + ' in three cars', all.every(a => a.includes(name)), JSON.stringify(all));
}
{
  const once = thrown('kagero', 24, tricks[360][1], 5);
  ok('a 360 is no save, no turn and no 720', !['Spinout save', 'Handbrake turn', '720', 'Donut'].some(n => once.includes(n)), once.join());
  const calmly = thrown('kagero', 15, (t, b) => ({ steer: Math.sin(t * 1.2) * 0.5, gas: b.speed < 16 ? 1 : 0 }), 30);
  ok('driving about is no trick', calmly.join() === '', calmly.join());
  const m = new C.Moves(tell);
  got.length = 0;
  m.tricks.sharp = 30;
  m.pass(1, 1.8, false, false);
  m.tricks.sharp = 5;
  m.pass(1, 1.8, false, false);
  ok('a car passed sideways, once', got.filter(g => g[0] === 'Sideways pass').length === 1);
}
got.length = 0;
{
  const m = new C.Moves(tell);
  run(m, 2, { deg: 20, room: 0.5 });
  const sum = got.reduce((a, g) => a + g[1], 0);
  ok('along a wall pays by the second', got.every(g => g[0] === 'Close to the wall' && !g[2]) && Math.abs(sum - 90 * 1.65) < 4, sum);
}
{
  // what the tape keeps is all there is: put back, the same things happen
  const drive = (m, seed) => {
    let x = seed;
    const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000; i++) {
      if (r() < 0.02) m.pass(r() < 0.5 ? -1 : 1, r() * 3, r() < 0.3, r() < 0.5);
      m.step(dt, { v: 20 + r() * 40, deg: r() < 0.5 ? 20 : 0, room: r() * 3, draft: i % 200 < 80 ? 0.5 : 0, road: 'a', grid: true, train: null });
    }
  };
  let all = true;
  for (let s = 1; s < 60; s++) {
    const m = new C.Moves(tell);
    drive(m, s);
    const kept = Object.fromEntries(C.KEPT.map(k => [k, m[k]]));
    got.length = 0;
    drive(m, s + 500);
    const first = JSON.stringify(got);
    Object.assign(m, kept);
    m.was = null;
    got.length = 0;
    drive(m, s + 500);
    all &&= JSON.stringify(got) === first && got.length > 5;
  }
  ok('put back by a rewind, the same follows', all);
}
// ---------- dares
const places = [];
for (let i = 0; i < 256; i++)
  places.push({ busy: i & 1, open: i & 2, street: i & 4, twoway: i & 8, draft: i & 16, grid: i & 32, train: i & 64, fresh: i & 128, top: 180 + (i % 7) * 25 });
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  seen = new Set();
let fits = true,
  sound = true,
  long = '';
for (const w of places)
  for (let l = 0; l < 3; l++)
    for (let i = 0; i < 12; i++) {
      const d = R.deal(w, l, rand, []);
      seen.add(d.k);
      fits &&= !!R.KINDS[d.k].fits(w);
      sound &&= d.aim > 0 && d.secs >= 8 && d.secs <= 260 && /^[A-Z0-9]/.test(d.text) && !/NaN|undefined|—|–/.test(d.text) && R.share(d) === 0;
      if (d.text.length > long.length) long = d.text;
    }
ok('every kind comes up, and only where it fits', fits && seen.size === R.IDS.length, [...seen].join());
ok('words and clocks make sense', sound);
console.log('      longest line:', long);
ok('not one of the last three again', Array.from({ length: 500 }, () => R.deal(places[255], 0, rand, ['near', 'slide', 'run']).k).every(k => !['near', 'slide', 'run'].includes(k)));
const still = { v: 0, kmh: 0, slide: 0, total: 0, wrong: false, wall: false, draft: 0, touched: false },
  one = (k, l = 0, w = places[251]) => R.deal(w, l, () => 0, R.IDS.filter(x => x !== k)),
  play = (d, sec, q, each) => {
    for (let t = 0; t < sec; t += dt) {
      each?.(d, t);
      const r = R.step(d, { ...still, ...(typeof q === 'function' ? q(t) : q) }, dt);
      if (r) return r;
    }
    return null;
  };
ok('left alone, every one goes within 16 s and none is lost', R.IDS.every(k => play(one(k), 16, {}) === 'gone'));
for (const k of R.IDS)
  for (let l = 0; l < 3; l++) {
    const d = one(k, l),
      K = R.KINDS[k],
      name = { near: 'Near miss', two: 'Between two cars', weave: 'Weave', sling: 'Slingshot', corner: 'Slide round the corner', train: 'Past the train' }[k];
    let next = 4;
    const r = play(
      d,
      400,
      t => ({ v: 90, kmh: 324, slide: t > 4 ? (t - 4) * 150 : 0, total: t > 4 ? (t - 4) * 400 : 0, wrong: t > 4, wall: t > 4, draft: t > 4 ? 1 : 0 }),
      (x, t) => name && t > next && (R.move(x, name), (next += 3)),
    );
    if (r !== 'won') ok(`${k} at level ${l} can be met`, false, JSON.stringify(d));
    const e = one(k, l);
    let once = false;
    // taken, and then nothing more
    const lost = play(e, 400, t => (t > 3 && t < 3.3 && !name ? { v: 90, kmh: 324, slide: e.aim * 0.2, total: e.aim * 0.2, wrong: true, wall: true, draft: 1 } : {}), (x, t) => name && t > 4 && !once && x.aim > 1 && ((once = true), R.move(x, name)));
    if (lost !== 'lost' && !(name && e.aim === 1 && lost === 'gone')) ok(`${k} at level ${l} can be missed`, false, lost + JSON.stringify(e));
  }
ok('every kind can be met and missed at every level', !bad);
{
  const d = one('clean');
  ok('one knock after another loses the clean one', play(d, 400, t => ({ v: 40, kmh: 144, touched: t > 6 })) === 'lost');
  for (const l of [0, 1, 2]) {
    const e = one('clean', l),
      kmh = e.least + 5;
    let hits = 0;
    ok(`one knock can be made good, level ${l}`, play(e, 400, t => ({ v: kmh / 3.6, kmh, touched: t > 10 && !hits++ })) === 'won');
  }
  ok('the skill gives time', R.deal(places[251], 0, () => 0, R.IDS.filter(x => x !== 'near'), 0.35).secs === Math.round(34 * 1.25 * 1.35));
  const k = new Knocks();
  ok('a brush is none, a knock counts once a second', !k.hit(KNOCK - 0.01) && k.hit(KNOCK) && !k.hit(20) && (k.step(1), k.hit(20)) && (k.step(1), !k.hit(KNOCK * 1.4, 0.5) && k.hit(KNOCK * 1.5, 0.5)));
  const f = one('fast');
  ok('the speed must be held in one go', play(f, 36, t => ({ kmh: t % 5 < 4 ? 400 : 100 })) === null);
  const early = one('near');
  R.move(early, 'Near miss');
  ok('nothing counts before it can be read', early.n === 0 && early.t < 0);
}
ok('harder by chapter and after three in a row', [1, 2, 3, 4, 5].map(c => R.levelOf(c, 0)).join() === '0,0,1,1,2' && R.levelOf(1, 3) === 1 && R.levelOf(5, 9) === 2);
const most = R.pay(5, 2, 99),
  least = R.pay(1, 0, 0);
ok('pay', least.cash === 30000 && most.cash === 704000 && R.pay(5, 2, 4).cash === most.cash, JSON.stringify([least, most]));
ok(
  'in a chase as many times over as the heat',
  [1, 2, 3, 4, 5].every(h => R.pay(3, 1, 2, h).cash === R.pay(3, 1, 2).cash * h && R.pay(3, 1, 2, h).fans >= R.pay(3, 1, 2).fans * h) &&
    R.pay(1, 0, 0, NaN).cash === 30000 &&
    R.times(9) === 5,
  JSON.stringify(R.pay(3, 1, 2, 3)),
);
// ---------- the save
const fresh = () => new Career({ cars: { tsubame: {} }, current: 'tsubame' });
const a = fresh();
ok('nothing in the save before the first', !('dares' in a.toJSON()));
const cash = a.state.cash,
  p = a.dare(0, 0);
a.dare(0, 1);
a.dare(0, 0);
ok('paid, counted, best row', a.state.cash > cash + p.cash && a.state.dares.n === 3 && a.state.dares.best === 2);
ok('read back whole', JSON.stringify(new Career(JSON.parse(JSON.stringify(a.toJSON()))).state.dares) === '{"n":3,"best":2}' && reads(a.toJSON()));
ok(
  'broken ones do no harm',
  [null, 3, 'x', [], {}, { n: -1 }, { n: NaN, best: 4 }, { n: 'many' }].every(d => !('dares' in new Career({ cars: { tsubame: {} }, current: 'tsubame', dares: d }).toJSON())) &&
    R.cleanDares({ n: 2, best: 50 }).best === 2,
);
console.log(bad ? `${bad} WRONG` : 'all right');
process.exit(bad ? 1 : 0);
