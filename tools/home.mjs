// Your own garage in Node: node tools/home.mjs [N] [SEED] (exits with 1)
// Prices and pace, old, new and broken saves, N random goes of buying, looks, cars and driving another: money adds up, nothing is paid for twice, the save is read back whole after each step.
// Then the plan of all five steps: every thing inside its walls, clear of the cars, the piers and of each other.
import * as H from '../js/home.js';
import { plan, SIZE, NEAR, FAR, outOf, DISC } from '../js/home/plan.js';
import { Career, CAR_IDS } from '../js/career.js';
import { reads } from '../js/readable.js';
import * as perks from '../js/perks.js';
import { trophies, total } from '../js/home/trophies.js';

const N = +process.argv[2] || 200,
  bad = [];
let seed = +process.argv[3] || 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296),
  pick = a => a[Math.floor(rnd() * a.length)],
  ok = (name, good, more = '') => {
    if (!good) bad.push(name);
    if (!good || process.env.SHOW) console.log(`${good ? 'ok ' : 'BAD'} ${name}${more === '' ? '' : ': ' + more}`);
  },
  copy = o => JSON.parse(JSON.stringify(o)),
  flat = o => JSON.stringify(Object.entries(o || {}).sort()),
  fresh = () => {
    const c = new Career();
    c.pickStarter('momo');
    return c;
  };

// ---- the data
const sum = a => a.reduce((x, y) => x + y, 0),
  steps = sum(H.STEPS.map(s => s.price)),
  things = sum(H.THINGS.map(t => t.price));
ok('five steps, each dearer', H.STEPS.length === 5 && H.STEPS.every((s, i) => !i || s.price > H.STEPS[i - 1].price));
ok('15 to 20 things, each with a name of its own', H.THINGS.length >= 15 && H.THINGS.length <= 20 && new Set(H.THINGS.map(t => t.id)).size === H.THINGS.length);
ok('no em dash, no empty text', ![...H.STEPS, ...H.THINGS].some(t => /—/.test(JSON.stringify(t)) || !t.text || !t.jp));
for (const t of H.THINGS) for (const k in t.perk || {}) ok(`${t.id}: a known effect`, !!perks.say(k, t.perk[k]), k);
{
  const all = { rise: { home: { tier: 5, has: H.THINGS.map(t => t.id) } } },
    p = H.perks(all);
  ok('effects are small', Object.values(p).every(v => Math.abs(v) <= 0.2), JSON.stringify(p));
  ok('a thing does nothing before its step', !H.perks({ rise: { home: H.clean({ tier: 0, has: ['tools'] }) } }) && !H.perks({ rise: { home: H.clean({ tier: 1, has: ['bar'] }) } }));
}

// ---- saves
const none = fresh();
ok('an old save: nothing there', H.tier(none.state) === 0 && !H.perks(none.state) && H.share(none.state) === 0 && !none.state.rise?.home);
for (const x of [null, 0, 'x', [], { tier: 'a' }, { tier: 99 }, { tier: -3, has: 5 }, { tier: 2, has: ['tools', 'tools', 'nope', null, {}], own: ['wall9', 7, 'floor1'], wall: 12, floor: 'x', light: -1, cars: [1, 'momo', 'momo'], sign: 50, told: 'q' }]) {
  let c;
  try {
    c = H.clean(x);
    const twice = H.clean(copy(c ?? null));
    ok('cleaned once is clean: ' + JSON.stringify(x)?.slice(0, 40), JSON.stringify(twice) === JSON.stringify(c));
    const s = { ...copy(none.toJSON()), rise: { home: x } },
      k = new Career(s);
    H.parked(k.state);
    H.looks(k.state);
    H.sign(k.state);
    H.perks(k.state);
    trophies(k.state);
    ok('a broken save can be written', reads(k.toJSON()));
  } catch (e) {
    ok('no throw on ' + JSON.stringify(x), false, e.message);
  }
}

// ---- random goes
let actions = 0;
for (let i = 0; i < N; i++) {
  const c = fresh(),
    st = c.state;
  st.cash = Math.floor(rnd() * 5e7);
  for (const id of CAR_IDS) if (rnd() < 0.5 && !st.cars[id]) c.addCar(id);
  let spent = 0;
  const from = st.cash,
    paid = new Set();
  for (let k = 0; k < 40; k++) {
    const what = pick(['grow', 'buy', 'buy', 'buy', 'look', 'look', 'car', 'drive', 'sign', 'told']),
      cash = st.cash,
      was = JSON.stringify(st.rise?.home || null);
    let r = { ok: true },
      price = 0,
      key = '';
    if (what === 'grow') {
      price = H.nextStep(st)?.price || 0;
      key = 'step' + (H.tier(st) + 1);
      r = H.grow(c);
    } else if (what === 'buy') {
      const t = pick(H.THINGS);
      price = t.price;
      key = t.id;
      r = H.buy(c, t.id);
    } else if (what === 'look') {
      const a = pick(['wall', 'floor', 'light']),
        n = Math.floor(rnd() * 5);
      price = H.lookPrice(st, a, n);
      key = a + n;
      r = H.setLook(c, a, n);
      if (r.ok) ok('the look is on', H.look(st, a) === n);
    } else if (what === 'car') {
      if (H.tier(st)) {
        const id = pick(Object.keys(st.cars));
        r = H.bringIn(st, id, pick(H.parked(st)));
        if (r.ok) ok('the car stands in it', H.parked(st).includes(id));
      }
    } else if (what === 'drive') c.select(pick(Object.keys(st.cars)));
    else if (what === 'sign' && H.tier(st)) H.nextSign(st);
    else if (what === 'told') {
      const n = H.news(st);
      if (n) {
        H.told(st, n);
        ok('told once', !H.news(st));
      }
    }
    if (r.ok && price) {
      ok('paid once: ' + key, !paid.has(key));
      paid.add(key);
      spent += price;
    }
    if (!r.ok) ok('a refusal changes nothing', st.cash === cash && JSON.stringify(st.rise?.home || null) === was && !!r.reason, what);
    if (st.cash !== from - spent || st.cash < 0) ok('money adds up', false, `${what} ${st.cash} ${from - spent}`);
    const json = copy(c.toJSON());
    if (!reads(json)) ok('read back whole after ' + what, false, JSON.stringify(json.rise));
    const again = new Career(json);
    if (flat(again.state.rise?.home) !== flat(st.rise?.home)) ok('the same after a reload, ' + what, false);
    const cars = H.parked(st);
    if (H.tier(st) && (cars[0] !== st.current || new Set(cars).size !== cars.length || cars.length > H.STEPS[H.tier(st) - 1].cars)) ok('the cars in it', false, cars.join());
    actions++;
  }
}
// a car that is gone
{
  const c = fresh();
  c.addCar('gekko');
  c.addCar('raiden');
  c.state.cash = 9e7;
  H.grow(c);
  H.grow(c);
  H.bringIn(c.state, 'gekko');
  delete c.state.cars.gekko;
  ok('a car that was sold is not on show', !H.parked(c.state).includes('gekko'));
}
ok('nothing won, nothing hangs', total(trophies(none.state)) === 0);

// ---- the plan
for (let t = 1; t <= 5; t++) {
  const p = plan(t),
    boxes = Object.entries(p.at)
      .filter(([, a]) => a.wall !== 'far' && a.wall !== 'floor')
      .map(([id, a]) => {
        const s = SIZE[id],
          [nx, nz] = outOf(a),
          x = a.x + (nx * s[1]) / 2,
          z = a.z + (nz * s[1]) / 2,
          w = Math.abs(nx) > 0.5 ? s[1] : s[0],
          d = Math.abs(nx) > 0.5 ? s[0] : s[1];
        return { id, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
      });
  ok(`step ${t}: a bay for every car`, p.bays.length >= H.STEPS[t - 1].cars);
  ok(`step ${t}: everything sold has its place`, H.THINGS.filter(x => x.from <= t).every(x => p.at[x.id]), H.THINGS.filter(x => x.from <= t && !p.at[x.id]).map(x => x.id).join());
  for (const b of boxes) {
    if (b.x0 < p.L - 0.06 || b.x1 > p.R + 0.06 || b.z0 < FAR || b.z1 > NEAR + 0.06) ok(`step ${t}: ${b.id} inside the walls`, false, [b.x0, b.x1, b.z0, b.z1].map(v => v.toFixed(2)).join());
    for (const o of boxes) if (o.id > b.id && Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0) > 0.06 && Math.min(b.z1, o.z1) - Math.max(b.z0, o.z0) > 0.06) ok(`step ${t}: ${b.id} and ${o.id} apart`, false);
    for (const c of p.bays) {
      const x = Math.max(b.x0, Math.min(c.x, b.x1)),
        z = Math.max(b.z0, Math.min(c.z, b.z1));
      if (c.table ? Math.hypot(x - c.x, z - c.z) < DISC : Math.abs(x - c.x) < 1.15 && Math.abs(z - c.z) < 2.4) ok(`step ${t}: ${b.id} clear of a car`, false);
    }
  }
}
console.log(`${actions} random actions. Steps ¥${steps.toLocaleString('en-US')}, things ¥${things.toLocaleString('en-US')}`);
console.log(bad.length ? `BAD ${bad.length}: ${[...new Set(bad)].slice(0, 12).join('; ')}` : 'fine');
process.exit(bad.length ? 1 : 0);
