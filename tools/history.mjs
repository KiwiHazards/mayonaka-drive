// Your car remembers (js/history.js), Node only: what is written, what is dropped, the save's size and round trip, broken saves,
// that nothing about a car's speed, setup or worth changes, cars that change hands, and every line read out. Exits with 1.
import { Career, CAR_STATS, CAR_IDS, EVENTS, RIVALS, carValue, ownedParts } from '../js/career.js';
import { FINDS } from '../js/finds.js';
import { REGULARS } from '../js/taxi-lines.js';
import { keeps } from '../js/sync.js';
import { reads } from '../js/readable.js';
import * as H from '../js/history.js';

let bad = 0;
const ok = (c, what) => {
  if (!c) {
    bad++;
    console.log('FAIL', what);
  }
};
const json = o => JSON.stringify(o);
let day = Date.UTC(2026, 9, 3);
H.time.now = () => new Date(day);
/** Equal, whatever order the keys are in */
const sorted = v =>
    Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v,
  same = (a, b) => json(sorted(a)) === json(sorted(b));
const round = c => new Career(JSON.parse(json(c.state)));
const whole = (c, what) => {
  const s = JSON.parse(json(c.state)),
    back = JSON.parse(json(round(c).state));
  ok(same(back, s), what + ': loads back exactly');
  ok(keeps(s, back) && reads(s), what + ': sync takes it');
};

const owner = () => {
  const c = new Career();
  c.pickStarter('momo');
  c.state.cash = 9e8;
  for (const id of CAR_IDS) if (!c.owns(id)) c.buyCar(id);
  return c;
};

// ---- a clean save
ok(!json(new Career().state).includes('tale'), 'a new game has no tale');
ok(!json(new Career({ cars: { momo: {} } }).state).includes('tale'), 'an old save gets none by being loaded');
let c = owner();
ok(H.entries(c.state.cars.momo.tale)[0].kind === 'g' && H.entries(c.state.cars.royale.tale)[0].value === 1, 'got is written');
whole(c, 'seven bought cars');

// ---- a drive
const drive = (c, o = {}) => {
  const d = new H.Drive();
  d.step(1, o.km ?? 5, c.state.current);
  for (let i = 0; i < (o.scrapes || 0); i++) (d.step(2, 0), d.crash(1.5, 'wall', 1, 0, 'showa'));
  if (o.hit) (d.step(2, 0), d.crash(o.hit, 'wall', -1, o.z ?? 0, 'bay'));
  if (o.slide) d.slid(o.slide, 'chuo');
  for (let i = 0; i < (o.calls || 0); i++) d.call('shinjuku');
  if (o.td) d.takedown(o.td);
  if (o.esc) d.escape(o.esc);
  return H.commit(c.state, d);
};
c = owner();
c.select('tsubame');
const before = { spec: json(c.spec()), rating: json(c.rating()), worth: carValue('tsubame', ownedParts(c.car)), setup: json(c.setup()) };
drive(c, { km: 12, scrapes: 3, hit: 14, slide: 2400.6, calls: 5, td: 'riku', esc: 3 });
let list = H.entries(c.car.tale);
const get = k => list.find(e => e.kind === k);
ok(get('h')?.value === 50 && get('h').where === 'w-bay', 'worst hit, km/h and where: ' + json(get('h')));
ok(get('s')?.value === 2401 && get('n')?.value === 5 && get('t')?.where === 'riku' && get('e')?.value === 3 && get('u'), 'slide, calls, takedown, police, night');
ok(c.car.tale.w[3] === H.PANELS.doorL, 'a big hit on the left door costs that panel');
drive(c, { hit: 9, slide: 900, calls: 1 });
list = H.entries(c.car.tale);
ok(get('h').value === 50 && get('s').value === 2401 && list.filter(e => e.kind === 'h').length === 1, 'records only go up, one of each');
day += 86400000;
drive(c, { km: 95 });
list = H.entries(c.car.tale);
ok(c.car.tale.n === 2 && get('m')?.value === 100 && get('q'), 'a second night, a distance mark, a long night');
ok(
  before.spec === json(c.spec()) && before.rating === json(c.rating()) && before.setup === json(c.setup()) && before.worth === carValue('tsubame', ownedParts(c.car)),
  'speed, setup and worth are the same to the last number',
);
const w = c.worn('tsubame');
ok(w.wear && w.wear.chips > 0.3 && !c.state.cars.tsubame.parts.wear, 'worn() carries the wear, the save does not');
whole(c, 'a driven car');
ok(json(round(c).worn('tsubame')) === json(w), 'the same wear every time');
const cash = c.state.cash,
  cost = H.repairCost(c.car);
ok(cost >= 15000 && cost <= 60000 && c.repair('tsubame').ok && c.state.cash === cash - cost, 'repair costs ' + cost);
ok(!H.wearOf(c.car) && !c.repair('tsubame').ok && H.entries(c.car.tale).some(e => e.kind === 'k'), 'like new, and written down');
ok(!c.worn('tsubame').wear, 'nothing to show after');
whole(c, 'a repaired car');
const poor = owner();
drive(poor, { hit: 12 });
poor.state.cash = 100;
ok(!poor.repair('momo').ok && H.wearOf(poor.car), 'no money, no repair, nothing lost');
const idle = owner();
drive(idle, { km: 0.01 });
delete idle.car.tale;
drive(idle, { km: 0.01 });
ok(!idle.car.tale, 'a car only looked at gets no tale');

// ---- events
c = owner();
const event = (c, id, r) =>
  H.ended(
    c.state,
    EVENTS.find(e => e.id === id),
    c.ended(id, r),
    r.score,
  );
event(c, 'boss1', { won: true, time: 90, lead: 10 });
list = H.entries(c.car.tale);
ok(list.some(e => e.kind === 'w' && e.where === 'boss1') && list.some(e => e.kind === 'b' && e.where === 'boss1'), 'a boss and a first win');
event(c, 'boss1', { won: true, time: 80, lead: 10 });
c.battle('riku', true);
c.battle('riku', true);
list = H.entries(c.car.tale);
ok(list.filter(e => e.kind === 'b').length === 1 && list.filter(e => e.kind === 'v').length === 1, 'once each');
whole(c, 'events');

// ---- forty entries, seven cars, under 6 KB; and the least important go first
c = owner();
const rivals = Object.keys(RIVALS),
  events = EVENTS.map(e => e.id);
for (const id of CAR_IDS) {
  const car = c.state.cars[id];
  for (let i = 0; i < 90; i++) {
    const kind = ['b', 'a', 't', 'v', 'x', 'h', 's', 'n', 'e', 'l', 'r', 'm', 'u'][i % 13];
    H.add(car, id, kind, { value: 1000 + i * 37, where: kind === 'h' ? 'w-yasukuni' : events[i % events.length] });
  }
  drive(c, { km: 200 });
  car.tale.n = 120;
  ok(H.entries(car.tale).length === H.MOST, id + ' holds ' + H.entries(car.tale).length);
  ok(H.entries(car.tale).some(e => e.kind === 'g'), id + ' never forgets how it came');
}
const size = CAR_IDS.reduce((a, id) => a + json(c.state.cars[id].tale).length + 8, 0);
console.log(`seven full books: ${size} bytes of save`);
ok(size < 6144, 'under 6 KB');
whole(c, 'full books');

// ---- broken saves: what is broken goes, the car stays, nothing is thrown
const junk = [null, 5, 'x', [], {}, { s: 'a', l: 7, w: 'no' }, { l: 'zz9 ?? h', s: -1 }, { s: 3, l: 'gfr qqq.x h1:zzzzzzz w2a.boss1', w: [1e99, -4, NaN, 500] }, { s: 3, k: Infinity, n: {}, d: [], t: '' }];
for (const tale of junk) {
  const x = new Career({ cars: { momo: { tale, parts: { engine: 2 } } } });
  ok(x.owns('momo') && x.state.cars.momo.parts.engine === 2, 'the car stays with ' + json(tale));
  ok(H.entries(x.state.cars.momo.tale).every(e => H.KINDS[e.kind]), 'only good entries');
  H.words(H.entries(x.state.cars.momo.tale)[0] || { kind: 'o', value: 9, where: '__proto__', night: 0 }, { rival() {}, event() {}, find() {}, rider() {} });
  whole(x, 'after ' + json(tale));
}
for (let n = 0; n < 4000; n++) {
  const bits = 'gfpolrwbczhsjnqemavtxuk0123456789:. -_#é';
  const l = Array.from({ length: (Math.random() * 60) | 0 }, () => bits[(Math.random() * bits.length) | 0]).join('');
  const t = H.clean({ s: n, l, w: [Math.random() * 1e4, -1, 3.7, 200] });
  ok(same(H.clean(t), t), 'cleaning twice changes nothing: ' + l);
}

// ---- pink slips: the pages travel with the car
c = owner();
for (const id of ['gekko', 'suisei']) delete c.state.cars[id];
c.state.current = 'momo';
let n = c.stake('emi', 'momo', { car: 'suisei', kept: { parts: {}, look: { paint: 0, wheels: 0, wing: 0, glow: 0 }, owned: [] } });
c.settle(n, 'win');
list = H.entries(c.state.cars.suisei.tale);
ok(list.filter(e => e.kind === 'o' && e.where === 'emi').length === 3 && list.some(e => e.kind === 'p'), 'a won car brings their pages');
ok(H.wearOf(c.state.cars.suisei), 'and some wear');
whole(c, 'after winning');
n = c.stake('jun', 'momo', { car: 'gekko', kept: { parts: {}, look: { paint: 0, wheels: 0, wing: 0, glow: 0 }, owned: [] } });
const mine = c.state.cars.momo.tale.l;
c.settle(n, 'lose');
ok(c.state.slip.lost[0].kept.tale.l.startsWith(mine) && c.state.slip.lost[0].kept.tale.l.endsWith('.jun'), 'your book goes with your car');
whole(c, 'after losing');
c = round(c);
n = c.stake('jun', 'suisei', { car: 'momo', kept: c.state.slip.lost[0].kept, back: true });
c.settle(n, 'win');
ok(H.entries(c.state.cars.momo.tale).at(-1).kind === 'r', 'won back, and says so');
whole(c, 'won back');

// ---- every line
const names = {
  event: id => EVENTS.find(e => e.id === id)?.name,
  rival: id => RIVALS[id]?.name.split(' ')[0],
  find: id => FINDS.find(f => f.id === id)?.name,
  rider: id => REGULARS.find(x => x.id === id)?.name,
};
for (const id of Object.keys(RIVALS).filter(id => !CAR_STATS[RIVALS[id].car].myth)) ok(H.OLD_LINES[id]?.length === 3, 'old owner lines for ' + id);
const where = { g: '', f: 'momo', p: 'emi', o: 'emi', l: 'jun', r: 'jun', w: 'clock1', b: 'boss1', c: '', z: '', h: 'w-bay', s: 'chuo', j: 'jump1', n: 'shinjuku', q: '', e: '', m: '', a: 'clock1', v: 'riku', t: 'riku', x: 'sleepy', i: 'mastered', u: '', k: '', y: '', d: '' };
const all = new Set();
for (const kind in H.KINDS) {
  ok(kind in where, 'a test for ' + kind);
  for (const value of [0, 1, 4, 120])
    for (let seed = 0; seed < 6; seed++) {
      const e = { kind, value: kind === 'o' ? seed % 3 : value, where: where[kind], night: 200 };
      for (const line of [H.words(e, names, seed), H.remark(e, names, seed)]) {
        ok(line && !/undefined|NaN|—|–/.test(line), `${kind}: ${line}`);
        all.add(line);
      }
    }
}
if (process.argv.includes('lines')) console.log([...all].sort().join('\n'));
ok(H.storyFans({}) === 0 && H.storyFans(c.state.cars.momo) > 0 && H.storyFans(c.state.cars.momo) <= 60, 'fans for a story');

console.log(bad ? `${bad} FAILED` : 'history: all right');
process.exit(bad ? 1 : 0);
