// node tools/slips.mjs [SEQUENCES] : pink slips in Node, no browser. Random sequences of offers, wins, losses, quits, page closes, crashes,
// reloads, broken saves, failed writes and saves swapped between two devices, through the real Slips and Career. A second, separate ledger
// says where every car and every yen should be, and each step is compared with it. Exits with 1 on any failure.
import { Career, GAUGE_IDS, GAUGES, CAR_IDS, CAR_STATS, CLASSES, EVENTS, PART_IDS, RIVALS, carValue, ownedParts, ratingOf } from '../js/career.js';
import { Slips, offerKind, canStake, theirsFor, QUIT_AFTER, CHAPTER } from '../js/slips.js';

const RUNS = +process.argv[2] || 10000,
  STEPS = 80;
let seed = 1;
const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647),
  int = n => Math.floor(rnd() * n),
  pick = list => list[int(list.length)],
  chance = p => rnd() < p,
  copy = o => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
const tally = {};
const count = k => (tally[k] = (tally[k] || 0) + 1);
const failures = [];
let where = '';
const check = (ok, what) => {
  if (!ok && failures.length < 20) failures.push(`${where}: ${what}`);
  if (!ok) count('FAILED');
};

// ---------------------------------------------------------------- the ledger
const carKey = c =>
  JSON.stringify([PART_IDS.map(p => [c.parts?.[p] || 0, c.had?.[p] || 0]), c.look.paint, c.look.wheels, c.look.wing, c.look.glow, c.gauge || null]);
const state = career => {
  const s = career.state;
  return {
    cash: s.cash,
    gauges: [...s.gauges].sort(),
    cars: Object.fromEntries(
      Object.keys(s.cars)
        .sort()
        .map(k => [k, carKey(s.cars[k])]),
    ),
    held: (s.slip?.lost || []).map(x => [x.r, x.car, carKey(x.kept), x.tried]),
    prize: s.slip?.prize ? [s.slip.prize.r, s.slip.prize.car, carKey(s.slip.prize.kept)] : null,
    stake: s.slip?.stake ? [s.slip.stake.r, s.slip.stake.mine, s.slip.stake.theirs.car] : null,
  };
};
// 'race' is the ledger's own note of the race that is on
const bare = o => JSON.stringify(o, (k, v) => (k === 'race' ? undefined : v));
const same = (a, b) => bare(a) === bare(b);
/** Everything the player owns or could get back, in yen */
const worth = career => {
  const s = career.state,
    v = (id, c) => carValue(id, ownedParts(c));
  return (
    s.cash +
    Object.entries(s.cars).reduce((a, [id, c]) => a + v(id, c), 0) +
    (s.slip?.lost || []).reduce((a, x) => a + v(x.car, x.kept), 0) +
    (s.slip?.prize ? v(s.slip.prize.car, s.slip.prize.kept) : 0)
  );
};
/** What a settled race should do to the ledger */
function settled(L, outcome) {
  const [r, mine, car] = L.stake,
    { back, theirs } = L.race;
  L.stake = L.race = null;
  if (outcome === 'void') return L;
  const i = back ? L.held.findLastIndex(x => x[0] === r && x[1] === car && !x[3]) : -1;
  if (outcome === 'lose') {
    if (back) L.held[i][3] = 1;
    L.held.push([r, mine, L.cars[mine], 0]);
    delete L.cars[mine];
  } else {
    const key = back ? L.held.splice(i, 1)[0][2] : theirs;
    if (L.cars[car]) L.prize = [r, car, key];
    else {
      // a car with no gauges of its own starts with those of the car that was put up
      const won = JSON.parse(key);
      won[5] ||= JSON.parse(L.cars[mine])[5];
      L.cars = Object.fromEntries(Object.entries({ ...L.cars, [car]: JSON.stringify(won) }).sort());
    }
  }
  return L;
}

// ---------------------------------------------------------------- a device
function device(saved) {
  const d = { disk: null, seen: null, live: null };
  const boot = text => {
    const career = new Career(text);
    const C = {
      career,
      meet: { offers: [] },
      battle: { on: false },
      mode: 'roam',
      time: 0,
      E: { pop() {} },
      save() {
        if (!career.state.current) return;
        // a failed write: what is on the disk stays as it was
        if (chance(d.fail || 0)) return count('failed writes');
        d.disk = JSON.stringify(career);
        d.seen = copy(d.live);
      },
      roam() {
        C.mode = 'roam';
      },
      start(ev) {
        C.slips.left();
        C.mode = 'run';
        C.time = 0;
        C.ev = ev;
      },
    };
    C.slips = new Slips(C);
    d.C = C;
    d.career = career;
  };
  d.boot = boot;
  d.live = saved;
  boot(null);
  return d;
}
/** The ledger of a save as it should read after loading: a race left on it is a loss if the page was closed, else nothing */
function loaded(L) {
  L = copy(L);
  if (L.stake) settled(L, L.race.left ? 'lose' : 'void');
  return L;
}
function reload(d, how = 'constructor') {
  const L = loaded(d.seen),
    was = JSON.parse(d.disk);
  if (how === 'replace') {
    d.C.slips.running = 0;
    d.career.replace(d.disk);
  } else d.boot(d.disk);
  d.C.mode = 'roam';
  d.live = L;
  check(same(state(d.career), L), `${how} reads ${JSON.stringify(state(d.career))} not ${JSON.stringify(L)}`);
  check(!d.career.state.slip?.stake, 'a stake is still open after loading');
  const again = new Career(JSON.stringify(d.career));
  check(same(state(again), L), 'loading twice gives something else');
  check(same(again.toJSON(), new Career(again.toJSON()).toJSON()), 'a save does not survive its own round trip');
  if (was.slip?.stake) count(was.slip.stake.left ? 'loaded after a page close (loss)' : 'loaded after a crash or early close (void)');
}

/** Spoil the pink slips part of a save. The garage and the money must come through untouched */
function spoil(d) {
  const o = JSON.parse(d.disk);
  const junk = () =>
    pick([null, 0, -1, 1e99, 'x', '__proto__', 'constructor', [], {}, [null], [{}], { r: 'riku' }, true, NaN, 'gekko']);
  const spoilIn = (node, depth) => {
    const keys = Object.keys(node);
    if (!keys.length) return;
    const k = pick(keys);
    if (node[k] && typeof node[k] === 'object' && depth < 3 && chance(0.6)) spoilIn(node[k], depth + 1);
    else if (chance(0.25)) delete node[k];
    else node[k] = junk();
  };
  if (!o.slip || chance(0.1)) o.slip = chance(0.5) ? junk() : { stake: { n: 1, r: junk(), mine: junk(), theirs: junk(), left: 1 } };
  else for (let i = 1 + int(3); i > 0; i--) o.slip && typeof o.slip === 'object' && spoilIn(o.slip, 0);
  let career;
  try {
    career = new Career(JSON.stringify(o));
  } catch (e) {
    return check(false, `a broken save throws: ${e.message} ${JSON.stringify(o.slip)}`);
  }
  count('broken saves');
  const s = career.state,
    st = o.slip?.stake;
  // only a stake that is still whole and was marked as left may take its one car
  const gone = Object.keys(o.cars).filter(id => !s.cars[id]);
  check(gone.length === 0 || (gone.length === 1 && st?.left && gone[0] === st.mine), `broken save lost ${gone}: ${JSON.stringify(o.slip)}`);
  check(s.cash === o.cash, `broken save changed money ${o.cash} to ${s.cash}`);
  check(Object.keys(s.cars).length >= 1, 'broken save left no car');
  check(!s.slip?.stake, 'broken save left a stake open');
  check(
    (s.slip?.lost || []).every(x => Object.hasOwn(CAR_STATS, x.car) && Object.hasOwn(RIVALS, x.r)),
    'broken record kept a car or rival that does not exist',
  );
  check(same(state(career), state(new Career(JSON.stringify(career)))), 'broken save does not settle down');
  // an old save knows nothing of pink slips and loads without it
  delete o.slip;
  const old = new Career(o);
  check(!('slip' in old.state) && same(Object.keys(old.state.cars), Object.keys(o.cars)), 'a save without slips loads differently');
}

// ---------------------------------------------------------------- the steps
const OPS = {
  drive(d) {
    const km = rnd() * 15;
    d.career.drive(km);
    d.C.save();
  },
  buy(d) {
    const id = pick(CAR_IDS);
    if (d.career.owns(id)) return;
    d.career.state.cash += CAR_STATS[id].price;
    d.live.cash += CAR_STATS[id].price;
    check(d.career.buyCar(id).ok, 'could not buy');
    d.live.cash -= CAR_STATS[id].price;
    d.live.cars = Object.fromEntries(Object.entries({ ...d.live.cars, [id]: carKey(d.career.state.cars[id]) }).sort());
    d.C.save();
  },
  part(d) {
    const id = pick(Object.keys(d.career.state.cars)),
      p = pick(PART_IDS),
      cost = d.career.partCost(id, p);
    if (d.C.slips.on) return;
    if (cost == null || chance(0.4)) {
      // an older part, or a better one from the store: free
      check(d.career.fitPart(id, p, Math.floor(rnd() * (d.career.ownedLevel(id, p) + 1))).ok, 'could not go back to a part');
      d.live.cars[id] = carKey(d.career.state.cars[id]);
      d.C.save();
      return;
    }
    d.career.state.cash += cost;
    check(d.career.buyPart(id, p).ok, 'could not fit a part');
    d.live.cars[id] = carKey(d.career.state.cars[id]);
    d.C.save();
  },
  /** buy a gauge for the player, or fit one already bought */
  gauge(d) {
    if (d.C.slips.on) return;
    const id = pick(Object.keys(d.career.state.cars)),
      k = pick(GAUGE_IDS);
    if (d.career.ownsGauge(k)) d.career.fitGauge(id, k, chance(0.8));
    else {
      d.career.state.cash += GAUGES[k].price;
      check(d.career.buyGauge(id, k).ok, 'could not buy a gauge');
      d.live.gauges = [...d.live.gauges, k].sort();
    }
    d.live.cars[id] = carKey(d.career.state.cars[id]);
    d.C.save();
  },
  story(d) {
    const open = EVENTS.filter(e => d.career.status(e.id).status === 'open');
    if (!open.length || d.C.slips.on) return;
    const e = pick(open),
      out = d.career.finish(e.id, { won: true, place: 1, time: 1, score: 1e6 });
    d.live.cash += out.cash;
    d.C.save();
  },
  race(d) {
    if (d.C.slips.on) return;
    const c = d.career,
      offers = Object.keys(RIVALS).filter(r => offerKind(c, r)),
      r = offers.length && chance(0.95) ? pick(offers) : pick(Object.keys(RIVALS)),
      id = chance(0.95) ? pick(Object.keys(c.state.cars)) : pick(CAR_IDS),
      kind = offerKind(c, r),
      may = !!kind && canStake(c, r, id).ok,
      t = theirsFor(c, r),
      before = worth(c);
    if (may) {
      // the rules, checked from outside
      const rest = Object.keys(c.state.cars).filter(x => x !== id);
      check(c.chapter() >= CHAPTER && rest.length >= 1, 'offered too early or with one car');
      for (const e of EVENTS) {
        const fits = x => !e.cls || CLASSES.indexOf(ratingOf(x, {}).class) <= CLASSES.indexOf(e.cls); // any car can go back to factory parts
        if (e.chapter <= c.chapter() && !c.state.done[e.id] && fits(id))
          check(rest.some(fits), `${id} was the only car for ${e.id} and could be put up`);
      }
    }
    const disk = d.disk,
      started = d.C.slips.start(r, id);
    check(started === may, `start ${r} ${id} returned ${started}, expected ${may}`);
    if (!started) return count('refused');
    d.live.stake = [r, id, t.car];
    d.live.race = { back: t.back, theirs: carKey(t.kept) };
    // start() saved before these lines: give the ledger on the disk the same race
    if (d.disk !== disk) d.seen = copy(d.live);
    check(c.state.current === id, 'not driving the car that was put up');
    check(worth(c) === before && !!c.state.cars[id], 'something moved before the race');
    check(c.stake(r, id, t) === 0, 'a second stake was accepted');
    count(t.back ? 'win-back races' : 'races');
  },
  time(d) {
    if (!d.C.slips.on) return;
    d.C.time += pick([1, 5, QUIT_AFTER, 30]);
    d.C.slips.step();
  },
  finish(d) {
    if (!d.C.slips.on) return;
    const won = chance(0.5),
      st = copy(d.career.state.slip.stake),
      before = worth(d.career);
    d.C.mode = 'done';
    settled(d.live, won ? 'win' : 'lose');
    d.C.slips.finish(won);
    after(d, st, won ? 'win' : 'lose', before);
    d.C.mode = 'roam';
    count(won ? 'wins' : 'losses');
  },
  quit(d) {
    if (!d.C.slips.on) return;
    const st = copy(d.career.state.slip.stake),
      before = worth(d.career),
      outcome = st.live ? 'lose' : 'void';
    check(!!st.live === d.C.time >= QUIT_AFTER, `after ${d.C.time} s the stake is ${st.live ? '' : 'not '}live`);
    settled(d.live, outcome);
    d.C.slips.left();
    after(d, st, outcome, before);
    d.C.mode = 'roam';
    count(outcome === 'lose' ? 'quit late (loss)' : 'quit early (void)');
  },
  /** close or reload the tab: the page says goodbye */
  close(d) {
    if (d.C.slips.on && d.career.state.slip.stake.live) d.live.race.left = 1;
    d.C.slips.mark(true);
    if (chance(0.15)) {
      // back from the browser's page cache after all
      if (d.live.race) delete d.live.race.left;
      d.C.slips.mark(false);
      return count('came back from the page cache');
    }
    if (d.disk) reload(d);
  },
  crash(d) {
    if (d.disk) reload(d);
  },
  take(d) {
    const p = d.career.state.slip?.prize;
    if (!p) return check(!d.career.take('money').ok, 'took a prize that was not there');
    const choice = pick(['money', 'look']),
      before = worth(d.career),
      value = carValue(p.car, ownedParts(p.kept)),
      owned = !!d.career.state.cars[p.car];
    check(!d.career.take('both').ok, 'took a choice that does not exist');
    if (choice === 'money') d.live.cash += value;
    else if (!owned) d.live.cars = Object.fromEntries(Object.entries({ ...d.live.cars, [p.car]: d.live.prize[2] }).sort());
    else {
      const have = JSON.parse(d.live.cars[p.car]),
        won = JSON.parse(d.live.prize[2]);
      d.live.cars[p.car] = JSON.stringify([have[0], ...won.slice(1, 5), have[5]]);
    }
    d.live.prize = null;
    check(d.career.take(choice).ok, 'could not take the prize');
    check(!d.career.take(choice).ok, 'took the prize twice');
    check(worth(d.career) === before - (choice === 'look' && owned ? value : 0), `taking ${choice} does not add up`);
    d.C.save();
    count('took ' + choice);
  },
};
/** A race has just been settled */
function after(d, st, outcome, before) {
  const c = d.career,
    gain = outcome === 'win' && !st.back ? carValue(st.theirs.car, ownedParts(st.theirs.kept)) : 0;
  check(worth(c) === before + gain, `${outcome}: worth ${before} + ${gain} became ${worth(c)}`);
  check(same(state(c), d.live), `${outcome}: ${JSON.stringify(state(c))} not ${JSON.stringify(d.live)}`);
  const snap = JSON.stringify(c);
  check(c.settle(st.n, 'lose') === null && c.settle(st.n, 'win') === null && JSON.stringify(c) === snap, 'settling twice changed something');
  d.C.slips.left();
  d.C.slips.finish(true);
  check(same(state(c), d.live), 'a second end of the same race changed something');
}

const weights = { drive: 14, buy: 5, part: 3, gauge: 5, story: 5, race: 20, time: 16, finish: 10, quit: 4, close: 4, crash: 3, take: 6 };
const bag = Object.entries(weights).flatMap(([k, n]) => Array(n).fill(k));
for (let run = 0; run < RUNS; run++) {
  seed = run * 7919 + 13;
  const devices = [0, 1].map(() => device(null));
  const [a, b] = devices;
  // both start from one garage, somewhere in the campaign
  const first = new Career();
  first.pickStarter(pick(['momo', 'tsubame']));
  first.state.fans = 1e6;
  if (chance(0.9)) {
    const id = pick(CAR_IDS.filter(x => !first.owns(x)));
    first.addCar(id);
  }
  if (chance(0.85))
    for (const e of EVENTS) if (e.chapter < 2 + int(2) && !e.road) first.state.done[e.id] = { medal: 'gold', best: 1 };
  for (const d of devices) {
    d.disk = JSON.stringify(first);
    d.boot(d.disk);
    d.live = state(d.career);
    d.seen = copy(d.live);
    d.fail = chance(0.3) ? 0.3 : 0;
  }
  let d = a;
  for (let step = 0; step < STEPS; step++) {
    where = `run ${run} step ${step}`;
    const r = rnd();
    if (r < 0.02) {
      // pick up the other device: the newer or older copy replaces what is here
      const other = d === a ? b : a,
        from = chance(0.5) ? d : other;
      d = other;
      if (from !== d) {
        d.disk = from.disk;
        d.seen = copy(from.seen);
      }
      reload(d, chance(0.5) ? 'replace' : 'constructor');
      count('changes of device');
    } else if (r < 0.06) spoil(d);
    else {
      const op = pick(bag);
      where += ' ' + op;
      OPS[op](d);
    }
    const n = Object.keys(d.career.state.cars).length;
    check(n >= 1, 'no car left');
    const s = d.career.state,
      fits = [...Object.values(s.cars), ...(s.slip?.lost || []).map(x => x.kept)].flatMap(c => Object.values(c.gauge || {}));
    check(
      fits.every(v => v === true || s.gauges.includes(v) || !GAUGES[v].price),
      'a fitted gauge is not owned',
    );
    check(Number.isFinite(d.career.state.cash) && d.career.state.cash >= 0, 'money is not a number');
    check(!!d.career.car, 'the current car is not owned');
    check(same(state(d.career), d.live), `state ${JSON.stringify(state(d.career))} not ${JSON.stringify(d.live)}`);
    if (failures.length) break;
  }
  if (failures.length) break;
}
// what a rival drives after winning a car, and where the class limit holds it back
{
  where = 'rivalCar';
  const c = new Career();
  c.addCar('momo');
  c.addCar('gekko');
  c.stake('riku', 'gekko', theirsFor(c, 'riku'));
  c.settle(1, 'lose');
  check(c.rivalCar('riku').car === 'gekko' && c.rivalCar('riku', null).car === 'gekko', 'the rival does not drive the car they won');
  check(c.rivalCar('riku', 'B').car === 'momo' && c.rivalCar('riku', 'S').car === 'gekko', 'class limit not kept');
  check(c.rivalCar('saeko').car === 'momo', 'another rival changed car');
}
console.log(`${RUNS} sequences of ${STEPS} steps`);
console.log(
  Object.entries(tally)
    .map(([k, v]) => `  ${k}: ${v.toLocaleString('en-US')}`)
    .join('\n'),
);
if (failures.length) {
  console.log(failures.join('\n'));
  process.exit(1);
}
console.log('cars and money always added up, and there was always at least one car');
