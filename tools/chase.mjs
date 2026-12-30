// node tools/chase.mjs [N=400] [SEED=1] : a chase as it is told (js/chase.js), the police radio (js/police-radio.js, js/police-lines.js),
// the report and its save. Node only, exits with 1.
//   the emitter's order over N made-up chases, also when the police call it out of turn; nothing that listens draws chance
//   every line: its words filled in, none longer than the HUD holds at 390 px (FIT), no long dash, a speaker in front
//   the radio: one line at a time, three seconds, a road block beats chatter, the switch
//   the report: grows with everything that broke; the bests; saves old and broken; what another copy of the game can read
import fs from 'fs';
const here = new URL('..', import.meta.url).pathname,
  C = await import('../js/chase.js'),
  R = await import('../js/police-radio.js'),
  { LINES, UNITS, ROADS } = await import('../js/police-lines.js'),
  { Career, CAR_STATS } = await import('../js/career.js'),
  { MYTHS } = await import('../js/myths.js'),
  { ROAD } = await import('../js/net.js'),
  { reads } = await import('../js/readable.js');
const arg = (k, d) => +(process.argv.find(a => a.startsWith(k + '='))?.split('=')[1] ?? d),
  N = arg('N', 400);
let seed = arg('SEED', 1),
  bad = 0,
  checks = 0;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296),
  ok = (v, what) => (checks++, v || (bad++, console.log('FAIL', what)));

// ---------- the emitter ----------
const real = Math.random;
let drew = 0;
Math.random = () => (drew++, real());
{
  const kinds = {};
  let longest = 0;
  for (let n = 0; n < N; n++) {
    const wire = C.createWire(),
      log = [],
      scanner = R.createScanner(),
      report = C.createReport(wire, () => {});
    wire.listen((k, a, b, c) => k !== 'tick' && log.push([k, a, b, c]));
    wire.listen((k, a, b, c) => scanner.hear(k, a, b, c));
    const words = () => ({ ...R.WORST, dist: () => 350 });
    // the police as a bad caller: things out of turn, twice, before the start and after the end
    const cars = Array.from({ length: 6 }, (_, i) => ({ id: i, gap: 20 })),
      wild = () => {
        const k = (rnd() * 12) | 0;
        if (k === 0) wire.tell('out', cars[(rnd() * 6) | 0], 'wreck', 0);
        else if (k === 1) wire.tell('block', 'bay', 900, 1);
        else if (k === 2) wire.tell('through', rnd() < 0.5, cars[0]);
        else if (k === 3) wire.tell('spikes', 'bay', 800, 'police');
        else if (k === 4) wire.tell('missed');
        else if (k === 5) wire.tell('join', (rnd() * 2) | 0, 3);
        else if (k === 6) wire.tell('heli', 'player');
        else if (k === 7) wire.tell('knock', cars[0], 3 + rnd() * 9, 'player');
        else if (k === 8) wire.tell('crash', 4);
        else if (k === 9) wire.tell('tool', 'jammer', 'player');
        else if (k === 10) wire.tell('flat', 'player');
        else wire.finish('end');
      };
    for (let chase = 0; chase < 3; chase++) {
      for (let i = 0; i < 4; i++) wild(); // before anything began: nothing may be heard of it
      wire.frame(0.1, true, false, 3, false, 120);
      let heat = 1 + ((rnd() * 3) | 0),
        seen = rnd() < 0.7,
        hidden = false,
        held = false;
      const out = new Set(),
        waves = rnd() < 0.3 ? 3 : 0;
      let block = false;
      if (rnd() < 0.15) wire.tell('warn', 'No lights on');
      wire.begin(heat);
      const steps = 20 + ((rnd() * 200) | 0);
      for (let i = 0; i < steps; i++) {
        if (rnd() < 0.2) seen = true;
        if (seen && rnd() < 0.1) hidden = !hidden;
        if (rnd() < 0.04) heat = Math.min(5, heat + 1 + (rnd() < 0.1 ? 1 : 0));
        if (rnd() < 0.05) held = !held;
        wire.frame(0.1, seen, hidden, heat, held, 60 + rnd() * 200);
        const k = rnd();
        if (k < 0.03) {
          const car = cars[(rnd() * 6) | 0];
          if (!out.has(car)) (out.add(car), wire.tell('out', car, rnd() < 0.5 ? 'push' : 'wreck', car.id % 2));
        } else if (k < 0.05 && !block) ((block = true), wire.tell('block', 'bay', 900, 0));
        else if (k < 0.08 && block) ((block = false), wire.tell('through', rnd() < 0.6, cars[0]));
        else if (k < 0.1) wire.tell('spikes', 'bay', 500, rnd() < 0.5 ? 'police' : 'heli');
        else if (k < 0.12) wire.tell(rnd() < 0.5 ? 'missed' : 'flat', 'player');
        else if (k < 0.14) wire.tell('join', (rnd() * 3) | 0, 2);
        else if (k < 0.16) wire.tell('knock', cars[0], rnd() * 12, 'player');
        else if (k < 0.17) wire.tell('heli', 'player');
        else if (k < 0.18) wire.tell('tool', ['jammer', 'pulse', 'decoy'][(rnd() * 3) | 0], 'player');
        else if (k < 0.184) wire.tell('aim');
        else if (k < 0.188) wire.tell('tool', rnd() < 0.5 ? 'lock' : 'tracker', 'police');
        else if (k < 0.2 && !waves) {
          // what they do together (js/tactics.js), told as it is there: each begun, then over
          const [a, z, x] = [['headon', 'dodged', 'bay'], ['roll', 'rolled', 'bay'], ['corner', 'turned', rnd() < 0.5 ? -1 : 1], ['drop', '', undefined]][(rnd() * 4) | 0];
          (wire.tell(a, x, x === 'bay' ? 900 : cars[0]), z && rnd() < 0.8 && wire.tell(z, rnd() < 0.5));
        } else if (k < 0.198 && waves) (out.clear(), (seen = rnd() < 0.5), (hidden = false), wire.next(heat, 2, waves));
        scanner.step(0.1, words);
        if (scanner.text) {
          longest = Math.max(longest, R.widthOf(scanner.text));
          ok(!scanner.text.includes('{'), 'a hole in: ' + scanner.text);
        }
      }
      const how = rnd();
      wire.finish(how < 0.45 ? 'away' : how < 0.9 ? 'caught' : 'end', heat, 1000);
      wire.finish('away', heat, 1000); // twice: the second says nothing
      void report;
    }
    const why = C.order(log);
    ok(!why, `chase ${n}: ${why}`);
    for (const [k] of log) kinds[k] = (kinds[k] || 0) + 1;
  }
  for (const k of ['start', 'seen', 'lost', 'found', 'heat', 'join', 'out', 'block', 'through', 'spikes', 'flat', 'missed', 'heli', 'tool', 'boxed', 'caught', 'away', 'wave', 'warn', 'end', 'headon', 'dodged', 'roll', 'rolled', 'corner', 'turned', 'drop'])
    ok(kinds[k] > 0, 'never told: ' + k);
  ok(longest <= R.FIT, 'a line of ' + longest);
  // and the checker itself knows a story that cannot have happened
  for (const [log, what] of [
    [[['found']], 'no chase'],
    [[['start', 1], ['found']], 'found before lost'],
    [[['start', 1], ['seen'], ['lost'], ['lost']], 'lost twice'],
    [[['start', 2], ['heat', 2]], 'heat that did not rise'],
    [[['start', 1], ['away', 1], ['out', 1]], 'after the end'],
    [[['start', 1], ['start', 1]], 'two at once'],
    [[['start', 1], ['through', true]], 'no block'],
    [[['start', 1], ['nonsense']], 'unknown kind'],
    [[['start', 4], ['dodged', true]], 'nothing came'],
    [[['start', 3], ['rolled']], 'no rolling block'],
    [[['start', 3], ['turned', true]], 'nobody at the corner'],
  ])
    ok(C.order(log) !== '', 'order() takes: ' + what);
  ok(Object.keys(C.KINDS).length >= 20, 'kinds');
}

// ---------- the lines ----------
{
  let n = 0;
  const words = { ...R.WORST },
    usual = { car: 'white Tsubame', road: 'Hibiya-dori', way: 'north', kmh: 164, dist: 350, unit: 'Car 12', n: 2, side: 'left' };
  for (const [key, list] of Object.entries(LINES)) {
    ok(Array.isArray(list) && list.length >= 2, key + ': at least two lines');
    ok(new Set(list).size === list.length, key + ': a line twice');
    for (const line of list) {
      n++;
      const full = R.fill(line, words),
        plain = R.fill(line, usual);
      ok(!full.includes('{') && !plain.includes('{'), `${key}: a word nobody fills in: ${line}`);
      ok(R.widthOf(full) <= R.FIT, `${key}: ${R.widthOf(full)} wide: ${full}`);
      ok(!/[\u2012-\u2015]| - /.test(line), `${key}: a dash: ${line}`);
      ok(/^(HQ|Sora 1|\{unit\}): \S/.test(line), `${key}: no speaker: ${line}`);
      ok(/[.?!]$/.test(line), `${key}: no full stop: ${line}`);
      ok(!/[A-Z]{3,}/.test(line.replace(/^HQ/, '')), `${key}: capitals: ${line}`);
    }
  }
  ok(n >= 120, n + ' lines');
  // every kind the radio can ask for has lines
  const sc = R.createScanner(),
    asked = new Set();
  const want = sc.want;
  sc.want = (key, rank, a) => (key && (asked.add(key), ok(LINES[key], 'no lines for ' + key)), want(key, rank, a)); // undefined: a tool nobody has
  for (const beat of ['camp', 'cruise', 'plain']) (sc.hear('start', 1, beat), sc.hear('end'));
  for (const duty of [false, true]) {
    sc.hear(duty ? 'duty' : 'start', 3);
    for (const kind of Object.keys(C.KINDS))
      for (const a of [0, 1, 2, 3, 4, 5, 'player', 'police', 'runner', 'slows', 'stops', 'away', 'spikes', 'block', 'lamp', 'jammer', 'pulse', 'decoy', 'lock', 'tracker'])
        for (const b of [0, 1, 6, 'player', 'police', 'runner', 'racer'])
          if (!['start', 'duty', 'end', 'tick'].includes(kind) && !(kind === 'heat' && !(a >= 2 && a <= 5))) sc.hear(kind, a, b, 'player');
    for (let t = 0; t < 1200; t++) (sc.hear('tick', 0.1, 100), t % 30 === 0 && sc.step(4, () => ({ ...usual })), t === 800 && sc.hear('lost'));
    sc.hear('end');
  }
  (sc.hear('start', 2), sc.hear('out', {}, 'wreck', 5), sc.hear('spikes', 'bay', 500, 'heli'), sc.hear('end')); // the white bike and the helicopter have lines of their own
  (sc.hear('start', 1, 'race'), sc.hear('end')); // a pursuit race (js/hotrace.js)
  for (const key of Object.keys(LINES)) ok(asked.has(key), 'lines nobody asks for: ' + key);
  // words: every paint has a colour, every car a name, every road too
  const fleet = fs.readFileSync(here + 'js/fleet.js', 'utf8'),
    paints = [...fleet.slice(fleet.indexOf('export const PAINTS'), fleet.indexOf('export const WHEELS')).matchAll(/name: '([^']+)'.*?hex: '(#[0-9a-f]{6})'/g)];
  ok(paints.length >= 11, 'paints read: ' + paints.length);
  const expect = { Pearl: 'white', 'Signal red': 'red', 'Harbour blue': 'blue', Lagoon: 'teal', Champagne: 'gold', 'Night plum': 'purple', Lemon: 'yellow', Graphite: 'grey', 'Night rain': 'navy', 'Last count': 'green', 'Far roar': 'silver' };
  for (const [, name, hex] of paints) {
    const c = R.colourOf(hex);
    ok(R.COLOURS.includes(c), `${name}: ${c}`);
    if (expect[name]) ok(c === expect[name], `${name} ${hex} is ${c}, not ${expect[name]}`);
  }
  for (const m of MYTHS) ok(R.COLOURS.includes(R.colourOf(m.paint.hex)), m.id + ' colour');
  for (let i = 0; i < 4096; i++) ok(R.COLOURS.includes(R.colourOf('#' + ((i >> 8) * 17).toString(16).padStart(2, '0') + (((i >> 4) & 15) * 17).toString(16).padStart(2, '0') + ((i & 15) * 17).toString(16).padStart(2, '0'))), 'colour ' + i);
  let longCar = 0,
    longRoad = 0;
  for (const id of Object.getOwnPropertyNames(CAR_STATS)) {
    const w = R.modelWord(CAR_STATS[id].name);
    ok(/^[A-Z][a-z]+$/.test(w), `${id}: ${w}`);
    longCar = Math.max(longCar, w.length);
  }
  ok('purple '.length + longCar <= R.WORST.car.length && R.COLOURS.every(c => c.length <= 6), 'a car name longer than the worst: ' + longCar);
  for (const r of Object.values(ROAD)) longRoad = Math.max(longRoad, R.roadWord(r).length);
  ok(longRoad <= R.WORST.road.length, 'a road name longer than the worst: ' + longRoad);
  ok(Object.values(ROADS).every(r => r.length <= R.WORST.road.length) && UNITS.flat().every(u => u.length <= R.WORST.unit.length), 'call signs and ring roads');
  ok(R.wayOf(0) === 'north' && R.wayOf(Math.PI / 2) === 'east' && R.wayOf(Math.PI) === 'south' && R.wayOf(-Math.PI / 2) === 'west' && R.wayOf(Math.PI * 2 + 0.3) === 'north', 'ways');
  ok(R.wayOf(ROAD.chuo.path.at(100).a) === 'north' && R.wayOf(ROAD.harumi.path.at(100).a) === 'east', 'Chuo-dori runs north, Harumi-dori east');
}

// ---------- the radio: one at a time ----------
{
  const sc = R.createScanner(),
    w = () => ({ car: 'white Tsubame', road: 'Hibiya-dori', way: 'north', kmh: 164, dist: () => 300 }),
    run = (sec, f) => {
      const seen = [];
      for (let t = 0; t < sec; t += 0.05) {
        f?.(t);
        const began = sc.step(0.05, w);
        if (began) seen.push([+t.toFixed(2), sc.key, sc.text]);
      }
      return seen;
    };
  sc.hear('start', 2);
  let seen = run(0.2);
  ok(seen.length === 1 && seen[0][1] === 'start', 'the start is said at once');
  // chatter waits its turn, and a line stays three seconds
  sc.hear('out', {}, 'wreck', 0);
  seen = run(5);
  ok(seen.length === 1 && seen[0][1] === 'out' && Math.abs(seen[0][0] - (R.SHOW + R.GAP - 0.2)) < 0.2, 'the next line after three seconds and a breath: ' + JSON.stringify(seen));
  // a road block cuts in
  run(4);
  sc.hear('found');
  run(0.5);
  ok(sc.key === 'found', 'found');
  sc.hear('block', 'hibiya', 900, 1);
  seen = run(0.2);
  ok(seen.length === 1 && seen[0][1] === 'block' && /300 m/.test(seen[0][2]), 'a road block beats what is being said, with its distance: ' + JSON.stringify(seen));
  // and beats chatter that came first
  run(4);
  sc.hear('knock', {}, 9, 'player');
  sc.hear('block', 'hibiya', 900, 1);
  sc.hear('knock', {}, 9, 'player');
  seen = run(1);
  ok(seen.length === 1 && seen[0][1] === 'block', 'the important one first');
  // old news is dropped: heard just as another line began, it would be three seconds late
  run(4);
  sc.hear('found');
  run(0.1);
  sc.hear('join', 0, 2);
  seen = run(8);
  ok(seen.length === 0, 'a line that waited too long is not said: ' + JSON.stringify(seen));
  // by itself it says something now and then, never two at once
  let two = 0,
    last = '';
  sc.hear('found');
  run(5);
  seen = run(120, () => sc.hear('tick', 0.05, 150));
  for (const s of seen) ((two += s[2] === last ? 1 : 0), (last = s[2]));
  ok(seen.length >= 6 && seen.length <= 14 && !two, 'chatter in two minutes: ' + seen.length);
  ok(seen.every(s => ['place', 'speed'].includes(s[1])), 'in sight: where and how fast');
  // a different line each time
  const first = new Set();
  run(4);
  for (let i = 0; i < LINES.out.length; i++) (sc.hear('out', {}, 'wreck', i % 2), run(4).forEach(s => first.add(s[2].replace(/^[^:]+: /, ''))));
  ok(first.size === LINES.out.length, 'no line twice before all were said: ' + first.size);
  // the switch
  sc.on = false;
  sc.clear();
  sc.hear('block', 'hibiya', 900, 1);
  ok(run(5).length === 0 && sc.text === '', 'switched off: nothing');
  sc.on = true;
  // on patrol: your own side
  sc.hear('duty', 3);
  seen = run(1);
  ok(seen[0]?.[1] === 'duty', 'duty');
  sc.hear('runner', 'stops', 2);
  seen = run(5);
  ok(seen[0]?.[1] === 'stops' && /2/.test(seen[0][2]), 'one stopped, two to go: ' + JSON.stringify(seen));
  sc.hear('out', {}, 'wreck', 0);
  ok(run(5).length === 0, 'on patrol nobody talks about you');
  sc.hear('end');
}
ok(drew === 0, 'chance was drawn ' + drew + ' times');
Math.random = real;

// ---------- the report ----------
{
  const wire = C.createWire();
  let got = null,
    how = '';
  const r = C.createReport(wire, (x, h) => ((got = x), (how = h)));
  const car = { gap: 10 };
  wire.begin(2);
  for (let i = 0; i < 900; i++) wire.frame(0.1, true, false, i > 500 ? 4 : 2, false, 100 + i / 10);
  const quiet = C.sum(r).cost;
  ok(quiet === 0, 'a chase with nothing broken costs nothing: ' + quiet);
  let before = 0;
  const grows = (what, f) => {
    f();
    const now = C.sum(r).cost;
    ok(now > before, what + ' costs: ' + before + ' to ' + now);
    before = now;
  };
  grows('a knock', () => wire.tell('knock', car, 8, 'player'));
  grows('a car in the traffic', () => wire.tell('crash', 5));
  grows('a unit out', () => wire.tell('out', car, 'push', 0));
  grows('an interceptor out', () => wire.tell('out', {}, 'wreck', 1));
  grows('a road block', () => wire.tell('block', 'bay', 900, 0));
  grows('spikes', () => wire.tell('spikes', 'bay', 500, 'police'));
  grows('the helicopter', () => wire.tell('heli', 'player'));
  wire.tell('through', true, car);
  wire.tell('missed');
  wire.tell('missed');
  wire.finish('away', 4, 130000);
  ok(how === 'away' && got.t === 90 && got.top === 190 && got.out === 2 && got.blocks === 1 && got.spikes === 2 && got.heat === 4 && got.cost % 10000 === 0, 'the report: ' + JSON.stringify(got));
  const rows = C.rows(got);
  ok(rows.length === 7 && rows[0][1] === '1:30' && rows[1][1] === '190 km/h' && rows[5][2] === '被害額' && /^¥[\d,]+$/.test(rows[5][1]), 'rows: ' + JSON.stringify(rows));
  // the bests
  const st = {};
  ok(C.keep(st, got).length === 0 && st.chase.n === 1 && st.chase.top === 190, 'the first chase sets every best without boasting');
  ok(C.keep(st, { ...got, top: 150, t: 200 }).join() === 't' && st.chase.t === 200 && st.chase.top === 190 && st.chase.n === 2, 'a longer one: only time is new');
  ok(C.keep(st, { t: -5, top: NaN, out: 1e9, blocks: 'x', spikes: null, cost: Infinity, heat: 9 }).length >= 0 && st.chase.out === 999 && st.chase.heat === 5 && st.chase.t === 200, 'nonsense is cut down: ' + JSON.stringify(st.chase));
  // saves
  for (const d of [null, undefined, 3, 'x', [], {}, { n: 0, t: 50 }, { n: 'many' }, { n: -1 }, { t: 9 }]) ok(C.cleanChase(d) === null, 'no chase in ' + JSON.stringify(d));
  const kept = C.cleanChase({ n: 2.7, t: 61.9, top: '212', out: -3, blocks: 1e12, spikes: NaN, cost: 123456789012, heat: 99, more: 1 });
  ok(JSON.stringify(kept) === JSON.stringify({ n: 2, t: 61, top: 212, out: 0, blocks: 999, spikes: 0, cost: 999990000, heat: 5 }), 'a broken one cleaned: ' + JSON.stringify(kept));
  const good = { n: 3, t: 214, top: 248, out: 4, blocks: 2, spikes: 1, cost: 18460000, heat: 5 };
  ok(JSON.stringify(C.cleanChase(good)) === JSON.stringify(good), 'a good one unchanged');
  const c = new Career(null);
  c.pickStarter('tsubame');
  ok(!('chase' in c.toJSON()), 'a new save has no chase');
  const save = JSON.parse(JSON.stringify(c.toJSON()));
  save.chase = good;
  const back = new Career(JSON.parse(JSON.stringify(save))).toJSON();
  ok(JSON.stringify(back.chase) === JSON.stringify(good), 'the save keeps it');
  ok(reads(save), 'this copy of the game reads its own save');
  ok(!reads({ ...save, chase: { ...good, heat: 6 } }), 'and leaves alone one it would cut down');
  ok(new Career({ ...save, chase: 'broken' }).toJSON().chase === undefined && new Career({ ...save, chase: 'broken' }).state.cash === c.state.cash, 'a broken one costs nothing');
}
console.log(`${checks} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
