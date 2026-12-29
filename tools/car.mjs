// node tools/car.mjs [ID ...] [FAST=1] : the one test that knows what a whole car is, Node only. Without a car: every car that can
// be bought. For each: its record (js/cars) complete and sound, rating and class, a lap against the best of its class, buying,
// parts and the engine swap, saves, the setup sheet, its book page and event, slides and walls (tools/slides.mjs and
// tools/crash.mjs for that car alone; FAST=1 leaves those two out). Prints one table and exits with 1 when anything fails.
// The half that needs the game drawn is tools/page/car.js: `node tools/car.mjs browser [ID ...] [PART=sound]` runs it (a server on
// PORT, pictures to OUT or tools/out/car) and exits with 1 on a FAIL line too.
import { spawnSync } from 'child_process';
import * as K from '../js/career.js';
import * as list from '../js/carlist.js';
import * as files from '../js/cars/index.js';
import * as sheet from '../js/setup.js';
import * as book from '../js/carbook.js';
import { HULL } from '../js/crash.js';
import { VOICES } from '../js/voices.js';
import { RACE } from '../js/slips.js';
import { comfortOf } from '../js/taxi.js';
import { lapTime } from '../js/drive.js';
import { bendAt } from '../js/gen.js';
import { reads } from '../js/readable.js';
const { Career, CAR_STATS, CAR_IDS, PART_IDS, EVENTS, ALL3, CLASSES } = K,
  { RECORDS, recordOf, GROUPS, fromOf, shapeOf } = list,
  here = new URL('..', import.meta.url).pathname,
  asked = process.argv.slice(2).filter(a => !a.includes('=')),
  ids = asked.length ? asked : RECORDS.map(r => r.id);
// the half in the game, with an exit code: tools/page.mjs itself always ends with 0
if (asked[0] === 'browser') {
  const part = process.argv.find(a => a.startsWith('PART=')),
    out = process.env.OUT || here + 'tools/out/car';
  let code = 0;
  for (const id of asked.length > 1 ? asked.slice(1) : [null]) {
    const r = spawnSync('node', [here + 'tools/page.mjs', out, 'page/car.js', ...(id ? ['ID=' + id] : []), ...(part ? [part] : [])], { encoding: 'utf8' }),
      text = r.stdout + r.stderr;
    console.log(text.trim());
    if (r.status || /FAIL|EVAL|not ready/.test(text) || !/\d+ failed/.test(text)) code = 1;
  }
  process.exit(code);
}
let bad = 0;
const table = [];
const flat = o =>
  JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const num = (...v) => v.every(x => typeof x === 'number' && Number.isFinite(x)),
  nums = (a, n) => Array.isArray(a) && a.length >= n && num(...a),
  lap = (id, skill = 0.9) => lapTime(K.specOf(id), bendAt, 6420, 6420, { skill, line: 0.62 }),
  STAT = ['name', 'jp', 'cls', 'price', 'kw', 'kg', 'grip', 'drive', 'top', 'drag', 'aero', 'brake', 'steer', 'slide', 'turbo', 'redline', 'speeds', 'voice'];

// ---------- the list itself ----------
const numbers = RECORDS.map(r => r.no);
if (new Set(numbers).size !== numbers.length || numbers.some((n, i) => n !== i + 1)) {
  bad++;
  console.log('FAIL the numbers of the records are 1 to ' + RECORDS.length + ', each once: ' + numbers.join(' '));
}
for (const name in files)
  if (files[name].id !== name) {
    bad++;
    console.log(`FAIL js/cars/index.js lists ${name}, whose record says it is ${files[name].id}`);
  }
if (CAR_IDS.join() !== 'momo,tsubame,royale,kagero,suisei,raiden,gekko') {
  bad++;
  console.log('FAIL the list of the seven is no longer the seven: ' + CAR_IDS);
}

for (const id of ids) {
  const r = recordOf(id),
    row = (what, ok, text = '') => {
      if (!ok) bad++;
      table.push([id, what, ok ? 'ok' : 'FAIL', text]);
    };
  if (!r) {
    row('record', false, 'no such car in js/cars/index.js');
    continue;
  }
  const c = CAR_STATS[id],
    p = r.parts || {},
    own = !!r.body;

  // ---------- the record ----------
  const missing = [
    ...STAT.filter(k => r.stats?.[k] == null).map(k => 'stats.' + k),
    ...['hull', 'roof', 'setup', 'hand', 'door', 'mirror', 'parts', 'book', 'swap'].filter(k => r[k] == null),
    ...(own ? ['tag', 'cabin'].filter(k => r[k] == null) : []),
    ...(GROUPS.some(g => g.id === r.group) ? [] : ['group']),
  ];
  row('record', !missing.length && c === r.stats, missing.length ? 'missing: ' + missing.join(', ') : `no ${r.no}, ${r.group}, from chapter ${fromOf(id)}`);
  row(
    'body and cabin',
    own ? typeof r.body === 'function' && typeof r.cabin === 'function' : !!r.first || !!recordOf(shapeOf(id)),
    own ? 'its own, in its file' : r.shape ? 'wears the shape of ' + r.shape : 'in js/fleet.js and js/interiors.js',
  );
  const [len, wid, off] = r.hull || [];
  row('hull', nums(r.hull, 3) && len > 2.8 && len < 5.6 && wid > 1.2 && wid < 2.2 && Math.abs(off) < 0.2 && HULL[id] === r.hull, `${len} x ${wid} m, ${off} ahead`);
  const f = r.roof || {};
  row(
    'roof spot',
    num(f.y, f.z, f.half) && f.y > 0.9 && f.y < 1.9 && Math.abs(f.z) < len / 2 && f.half > 0.2 && f.half < wid / 2,
    `${f.y} m up, ${f.z} m behind the middle, ${f.half} m either side`,
  );
  row(
    'where parts go',
    nums(p.front, 2) && nums(p.rear, 2) && p.core?.length === 2 && p.core.every(x => nums(x, 7)) && num(p.pipe) && nums(p.plate, 1) && p.pipe < len / 2 - off + 0.06,
    `tailpipe ends at ${p.pipe}, the hull at ${(len / 2 - off).toFixed(2)}`,
  );
  row('door, mirror', nums(r.door, 2) && r.door[0] < r.door[1] && num(r.mirror?.w, r.mirror?.h, r.mirror?.d, r.mirror?.n) && nums(r.mirror?.thick, 2), `door ${r.door}`);

  // ---------- figures ----------
  const rate = K.ratingOf(id, {}),
    full = K.ratingOf(id, ALL3),
    x = K.ratingOf(id, { ...Object.fromEntries(PART_IDS.map(k => [k, 4])), swap: 1 });
  row('rating and class', rate.class === c.cls && CLASSES.includes(c.cls), `${rate.class} ${rate.pi}, the record says ${c.cls}`);
  const same = CAR_IDS.filter(k => CAR_STATS[k].cls === c.cls),
    laps = [0.8, 0.9, 1].map(skill => [lap(id, skill), Math.min(...same.map(k => lap(k, skill)))]);
  row(
    'lap against its class',
    laps.every(([mine, best]) => mine > best * 0.99),
    `${laps[1][0].toFixed(1)} s, the best of the seven in class ${c.cls} ${laps[1][1].toFixed(1)} s`,
  );
  const spec = K.specOf(id, {}),
    top = K.specOf(id, ALL3);
  row(
    'physics',
    num(spec.power, spec.mass, spec.grip, spec.brake, spec.aero, ...spec.gears) && spec.gears.length === c.speeds && top.power > spec.power,
    `${Math.round(c.kw * 1.341)} hp, ${c.kg} kg, ${c.drive}, ${c.speeds} gears to ${c.real || c.top} km/h`,
  );
  row('voice', !!VOICES[c.voice] && !!VOICES[r.swap?.stats?.voice || c.voice], `${c.voice}${r.swap?.stats?.voice ? ', swapped ' + r.swap.stats.voice : ''}`);
  row('parts and swap', x.class === 'X' && full.pi > rate.pi && x.pi > full.pi && num(r.swap?.price) && !!r.swap?.name, `all parts ${full.class} ${full.pi}, everything ${x.class} ${x.pi}`);

  // ---------- buying ----------
  const at = chapter => {
    const k = new Career({ cash: 9e7, cars: { [id === 'momo' ? 'tsubame' : 'momo']: {} }, current: id === 'momo' ? 'tsubame' : 'momo' });
    for (const e of EVENTS) if (e.chapter < chapter && !e.beside) k.state.done[e.id] = { medal: 'gold', best: 90 };
    return k;
  };
  let sold = true;
  for (let n = 1; n <= 5; n++) {
    const k = at(n),
      cash = k.state.cash,
      got = k.buyCar(id);
    sold &&= got.ok === n >= fromOf(id) && cash - k.state.cash === (got.ok ? c.price : 0) && !k.buyCar(id).ok;
  }
  const poor = new Career({ cash: c.price - 1, cars: { [id === 'momo' ? 'tsubame' : 'momo']: {} }, current: id === 'momo' ? 'tsubame' : 'momo' });
  for (const e of EVENTS) if (!e.beside) poor.state.done[e.id] = { medal: 'gold', best: 90 };
  sold &&= !poor.buyCar(id).ok && !poor.owns(id) && poor.state.cash === c.price - 1;
  row('buying', sold, `${c.price.toLocaleString('en')} yen, from chapter ${fromOf(id)}, never twice, not one yen short`);

  // ---------- parts, swap and saves at random ----------
  let s = 53 + r.no,
    sound = true,
    swaps = 0;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let run = 0; run < 60; run++) {
    const k = new Career({ cash: 9e7, cars: { [id]: {} }, current: id }),
      worth = () => K.carValue(id, K.ownedParts(k.car));
    if (rnd() < 0.5) for (const e of EVENTS) if (!e.beside) k.state.done[e.id] = { medal: 'gold', best: 90 };
    for (let i = 0; i < 40; i++) {
      const part = PART_IDS[(rnd() * PART_IDS.length) | 0],
        was = [worth(), k.state.cash],
        q = rnd();
      if (q < 0.5) k.buyPart(id, part);
      else if (q < 0.8) k.fitPart(id, part, (rnd() * 4) | 0);
      else if (q < 0.86) swaps += k.buySwap(id).ok ? 1 : 0;
      else if (q < 0.93) k.setSetup(id, 'fd', 3 + rnd() * 2);
      else k.setLook(id, { paint: (rnd() * 8) | 0 });
      if (q < 0.8) sound &&= was[1] - k.state.cash === worth() - was[0];
      sound &&= k.state.cash >= 0 && num(k.rating(id).pi) && CLASSES.includes(k.rating(id).class);
    }
    const text = JSON.stringify(k);
    sound &&= flat(new Career(text).state) === flat(k.state) && reads(JSON.parse(text));
  }
  row('parts, swap and saves', sound && swaps > 0, `60 random careers come back the same, ${swaps} swaps bought`);
  let broken = true;
  for (const junk of [null, 1, 'x', [], { parts: { engine: 99, zz: 1, swap: 7 } }, { parts: null, look: 'red', owned: 3, tale: 9, had: { engine: -4 } }]) {
    const k = new Career({ cash: 5, cars: { [id]: junk, nonsense: {} }, current: id });
    broken &&= k.state.cash === 5 && k.owns(id) && !k.owns('nonsense') && num(k.rating(id).pi) && flat(new Career(JSON.stringify(k)).state) === flat(k.state);
  }
  row('broken saves', broken, 'six bad rows for this car settle and cost nothing');

  // ---------- setup, book, taxi, pink slips, event ----------
  const def = sheet.defaults(id, spec),
    keys = Object.keys(r.setup || {}),
    applied = sheet.apply(id, spec, {});
  row(
    'setup sheet',
    keys.every(k => k in def && def[k] === r.setup[k]) && ('split' in def) === (c.drive === 'awd') && flat(applied) === flat(spec),
    `${keys.length} values of its own, the factory sheet changes nothing`,
  );
  const page = book.BOOK[id] || [];
  row('car book', page.length === 4 && page.every(q => book.TEXT[q.kind] && q.need > 0) && book.goals({}, id).length === 4, page.map(q => q.kind + ' ' + q.need).join(', '));
  row('taxi and pink slips', ['soft', 'plain', 'hard'].includes(comfortOf(id)) && RACE.hand[id] > 0.6 && RACE.hand[id] <= 1.05, `rides ${comfortOf(id)}, hand ${RACE.hand[id]}`);
  const mine = EVENTS.filter(e => e.only === id);
  if (r.events || mine.length) {
    const e = mine[0],
      k = e && at(e.chapter);
    if (k) k.state.fans = 1e6;
    const closed = k && !k.eligible(e.id).ok;
    if (k) {
      k.addCar(id);
      k.state.current = id;
    }
    row(
      'its event',
      mine.length === 1 && e.beside && e.late && closed && k.eligible(e.id).ok && fromOf(id) <= e.chapter && EVENTS.indexOf(e) > EVENTS.findLastIndex(x => !x.only),
      e ? `${e.id} "${e.name}", chapter ${e.chapter}, for this car alone, after all the others` : 'none in EVENTS',
    );
  }

  // ---------- slides and walls ----------
  if (!process.env.FAST)
    for (const tool of ['slides', 'crash']) {
      const run = spawnSync('node', [here + `tools/${tool}.mjs`], { env: { ...process.env, CARS: id }, encoding: 'utf8', maxBuffer: 1e8 }),
        lines = (run.stdout || '').trim().split('\n'),
        fails = lines.filter(l => /^(FAIL|BROKEN)/.test(l));
      row(tool === 'slides' ? 'slides' : 'reversing and walls', run.status === 0, fails.length ? fails.slice(0, 2).join(' | ').slice(0, 150) : lines.at(-1).slice(0, 110));
    }
}

const w = [0, 1, 2].map(i => Math.max(...table.map(t => t[i].length)));
let last = '';
for (const t of table) {
  if (t[0] !== last && last) console.log('');
  last = t[0];
  console.log(`${t[0].padEnd(w[0])}  ${t[1].padEnd(w[1])}  ${t[2].padEnd(4)}  ${t[3]}`);
}
console.log(`\n${ids.length} car${ids.length > 1 ? 's' : ''}, ${table.length} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
