// node tools/mix.mjs : who drives where (js/mix.js), without the game. Shares, places, sizes; that an event draws no chance number and
// meets nobody new; bodies put on and taken off at random always leave every car as it was. Exits with 1.
import { NAMES, RULES, SHARE, Mix, allowed, choose, placeOf } from '../js/mix.js';
import { HULL, hull } from '../js/crash.js';
import { ROAD, ROADS, DOWN } from '../js/net.js';
let n = 0,
  bad = 0;
const ok = (c, what) => {
  n++;
  if (!c && bad++ < 30) console.log('FAIL', what);
};
const OLD = { Taxi: 4.7, Saloon: 4.95, 'Kei van': 3.2, 'Decorated truck': 8.6, Coupe: 4.2, 'City bus': 10.6 },
  NEW = { 'Night bus': 11.9, 'Flatbed lorry': 8.5, Dekotora: 9.8, 'Flower van': 3.25, Scooter: 1.9 };

// ---- the table
for (const [place, share] of Object.entries(SHARE)) {
  const sum = Object.values(share).reduce((a, x) => a + x, 0);
  ok(sum > 0 && sum < 0.7, `${place}: ${sum} of the cars are new`);
  for (const name in share) ok(RULES[name], `${place}: ${name}`);
  const got = {};
  for (let i = 0; i < 1000; i++) {
    const who = choose(place, i / 1000);
    got[who] = (got[who] || 0) + 1;
  }
  for (const name in share) ok(Math.abs(got[name] / 1000 - share[name]) < 0.002, `${place}: ${name} ${got[name]}`);
}
for (const R of ROADS) {
  const p = placeOf(R.id);
  for (const name in SHARE[p] || {}) ok(allowed(name, R.id), `${name} on ${R.id}`);
  for (const name of NAMES) {
    if (RULES[name].heavy) ok(!allowed(name, R.id) === (R.di === DOWN || R.id === 'pass'), `${name} on ${R.id}`);
    if (RULES[name].town) ok(allowed(name, R.id) === (R.di === DOWN || R.id === 'garage' || ['shibuya', 'asakusa'].includes(R.id)), `${name} on ${R.id}`);
  }
}
ok(!SHARE[placeOf('pass')] && placeOf('wangan') === 'wangan' && placeOf('chuodo') === 'far' && placeOf('showa') === 'city', 'places');
ok(SHARE.wangan.Dekotora === Math.max(...Object.values(SHARE).map(s => s.Dekotora || 0)), 'the Wangan is where the dekotora belongs');
// downtown knows a model by its length (js/city.js, conflicts)
const codes = [...Object.values(OLD), ...Object.values(NEW)].map(l => Math.round(l * 10));
ok(new Set(codes).size === codes.length && Math.max(...codes) < 128, 'lengths differ: ' + codes);
for (const name of NAMES) ok(HULL[name] && Math.abs(HULL[name][0] - NEW[name]) < 0.35, name + ': its size');

// ---- the pool, with stand-ins for the models
const part = () => ({ group: { visible: false } }),
  types = o => Object.entries(o).map(([name, length]) => ({ name, length, kmh: [40, 60], make: part })),
  old = types(OLD),
  traffic = Array.from({ length: 13 }, (_, i) => ({ ty: old[i % 6], o: part(), on: false, len: old[i % 6].length })),
  camp = {
    mode: 'roam',
    ev: null,
    battle: {},
    school: {},
    ramps: { cars: [] },
    paths: {},
    drop(t) {
      t.on = false;
      t.o.group.visible = false;
      this.mix.bare(t);
    },
  },
  mix = (camp.mix = new Mix({ traffic, haulers: () => types(NEW), setLayer() {}, scene: { add() {} } }, camp)),
  first = traffic.map(t => [t.ty, t.o, t.len]);
let drawn = 0;
const real = Math.random;
Math.random = () => (drawn++, real());
mix.ready();
ok(drawn === 0, 'building draws no chance number');
const whole = when => {
  const worn = new Set();
  traffic.forEach((t, i) => {
    if (t.guise) {
      const B = mix.bodies[t.guise - 1];
      ok(B.t === t && t.o === B.o && t.ty === B.ty && t.len === B.ty.length, when + ': wears it');
      ok(!worn.has(t.guise), when + ': one body, two cars');
      worn.add(t.guise);
      ok(!first[i][1].group.visible, when + ': its own body is put away');
    } else ok(t.ty === first[i][0] && t.o === first[i][1] && t.len === first[i][2], when + ': as it was');
    ok(t.o.group.visible === t.on, when + ': seen when it is there');
    if (t.body) ok(t.body === hull(t).body && t.wid === hull(t).wid, when + ': its size');
  });
  mix.bodies.forEach((B, i) => ok(!B.t || B.t.guise === i + 1, when + ': who has it'));
};
const roads = ['roppongi', 'bay', 'wangan', 'chuodo', 'showa', 'pass'];
for (let i = 0; i < 20000; i++) {
  const t = traffic[(real() * 13) | 0],
    x = real();
  if (!t.on && x < 0.6) {
    const road = roads[(real() * roads.length) | 0],
      d = drawn;
    mix.wear(t, road);
    ok(drawn === d + 1, 'one number a car');
    ok(!t.guise || (allowed(t.ty.name, road) && SHARE[placeOf(road)]?.[t.ty.name]), `${t.ty.name} on ${road}`);
    if (mix.heavy(t)) ok(Math.abs(mix.lane(t, -2.1)) === 5.4, 'the kerb lane');
    if (real() < 0.3) mix.bare(t);
    else t.on = t.o.group.visible = true;
  } else if (x < 0.8) camp.drop(t);
  else if (t.on) mix.put(t, (real() * (mix.bodies.length + 1)) | 0); // as a rewind does, also from under another car
  if (i % 10 === 0) whole('random');
}
mix.plain();
whole('plain');
ok(
  traffic.every(t => !t.guise),
  'plain: everybody as before',
);
for (const [k, v] of [
  ['ev', {}],
  ['mode', 'grid'],
  ['battle', { on: true }],
  ['school', { on: true }],
]) {
  const was = camp[k],
    d = drawn;
  camp[k] = v;
  for (const t of traffic) for (const r of roads) mix.wear(t, r);
  ok(drawn === d && traffic.every(t => !t.guise), `${k}: nobody new and no chance number`);
  camp[k] = was;
}
// a car you have borrowed keeps its body whatever drops it, until it is handed back
{
  const t = traffic[0];
  mix.dress(t, 'Night bus');
  const o = t.o;
  t.taken = true;
  camp.drop(t);
  mix.plain();
  ok(t.o === o && t.guise, 'borrowed: keeps its body');
  t.taken = false;
  camp.drop(t);
  ok(!t.guise && t.o === first[0][1], 'handed back: its own again');
}
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
