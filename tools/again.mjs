// node tools/again.mjs [RUNS=60] [SEED=1] : another night in Node. The first night is what it always was, event by event, against an
// older build when BASE=/dir is given; beginning again takes nothing from anybody (full, partial, old and broken saves, with a reload
// after every step); a whole second and third night played to the end; pay, rivals, gifts and paint; one save on every device
// (js/sync.js, both ways, with devices that are behind); the copy kept and brought back. Exits with 1.
import { Career, EVENTS, CAR_STATS, CAR_IDS, RIVALS, eventById } from '../js/career.js';
import * as A from '../js/again.js';
import { reads } from '../js/readable.js';
import { bare, createBackups, createSync, decide, fromBase64, hash, keeps, toBase64 } from '../js/sync.js';
import { SCENES, chain } from '../js/story.js';
import { STAMPS } from '../js/stamps.js';
import * as rise from '../js/rise.js';
import { whole } from '../js/harm.js';

const arg = (k, d) => +(process.argv.find(a => a.startsWith(k + '='))?.split('=')[1] ?? process.env[k] ?? d),
  RUNS = arg('RUNS', 60),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  copy = o => JSON.parse(JSON.stringify(o));
let bad = 0,
  checks = 0,
  seed = arg('SEED', 1) >>> 0;
const ok = (v, t) => {
  checks++;
  if (!v && bad++ < 40) console.log('BAD', t);
  return v;
};
const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0), ((seed ^ (seed >>> 13)) >>> 0) / 2 ** 32),
  pick = a => a[Math.floor(rnd() * a.length)];

/** Everything somebody owns or has done: none of it may be less afterwards */
const owned = s => {
  const { rise: r, stats, ...rest } = copy(s);
  return { ...rest, stats, rise: r ? Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'again')) : {} };
};
const reload = (c, why) => {
  const raw = c.toJSON();
  ok(reads(raw), why + ': the save cannot be read back whole');
  const n = new Career(copy(raw));
  ok(same(n.toJSON(), raw) || keeps(raw, n.toJSON()), why + ': a reload changes the save');
  return n;
};
const result = e =>
  e.type === 'race'
    ? { place: 1 + Math.floor(rnd() * 3), time: 100 }
    : e.type === 'duel'
      ? { won: true, time: 90 + rnd() * 20 }
      : e.duty === 'join' || e.target
        ? { won: true, score: e.target[pick([0, 1, 2])], time: 50 }
        : { won: true, time: e.times ? e.times[pick([0, 1, 2])] : 60 + rnd() * 20, score: 1 };
/** The story played to `until` chapters' bosses, with the bar's story on `side` */
function play(c, { to = 5, side = 'house', bar = true, share = 1, why = '' }) {
  for (let ch = 1; ch <= to; ch++) {
    const list = EVENTS.filter(e => A.isStory(e) && e.chapter === ch).sort((a, b) => !!a.boss - !!b.boss);
    for (const e of list) {
      if (!e.boss && rnd() > share) continue;
      if (c.now(e.id)) continue;
      c.state.fans = Math.max(c.state.fans, e.needFans || 0);
      ok(c.status(e.id).status === 'open', `${why}: ${e.id} is ${c.status(e.id).status} in chapter ${c.storyChapter()}`);
      c.ended(e.id, result(e));
    }
    if (!bar) continue;
    for (let i = 0; i < 40; i++) {
      const b = c.beat();
      if (b.done || b.wait) break;
      if (b.scene) ok(c.sawScene(b.scene, SCENES[b.scene].choose ? side : undefined).ok, `${why}: scene ${b.scene}`);
      else ok(c.finishJob(b.job, { won: true, time: 60 + rnd() * 60 }).won, `${why}: job ${b.job}`);
    }
  }
}
const hurt = n => Object.assign(whole({}), { engine: n }); // a car brought home like this
function veteran({ all = true, bar = true, side = 'house', share = 1 } = {}) {
  const c = new Career(null);
  c.pickStarter('momo');
  play(c, { side, bar, share, why: 'first night' });
  if (all) {
    c.state.cash = 9e8;
    for (const id of Object.keys(CAR_STATS)) c.buyCar(id);
    for (const e of EVENTS) if (!A.isStory(e) && !e.season && c.status(e.id).status !== 'locked') c.ended(e.id, result(e));
    c.buyTool('spikes');
    for (const p of ['engine', 'tyres']) for (let i = 0; i < 4; i++) c.buyPart(c.state.current, p);
    c.battle('riku', true);
    c.bankSkill(20000);
    c.state.stats.km = 900;
    // scars and gold seams (js/kintsugi.js), and the switches of house mode (js/club.js)
    for (const id of ['race2', 'boss1', 'clock1']) c.scarred(id, hurt(0.5));
    c.scarred(null, hurt(0.8));
    for (const id of ['a1', 'a2', 'e1']) ok(c.fillSeam(id).ok, 'seam ' + id);
    c.state.club = { on: 1, trip: 'soft', told: 1 };
  }
  return c;
}

// ---------- the first night is what it was ----------
{
  const c = new Career(null);
  c.pickStarter('momo');
  ok(A.round(c.state) === 0 && !c.state.rise, 'nothing is written before a night is begun');
  for (const e of EVENTS) {
    ok(A.edge(c.state, e) === 0 && A.worth(c.state, e) === 1 && A.blurb(c.state, e) === e.blurb && !A.said(c.state, e, 0), e.id + ' differs in the first night');
    ok(c.now(e.id) === c.state.done[e.id], e.id);
  }
  for (const id in SCENES) ok(A.scene(c.state, id) === SCENES[id], 'scene ' + id);
  ok(!A.perks(c.state) && !A.paints(c.state).length && c.storyChapter() === c.chapter() && c.story === c.state.story, 'first night');
  ok(!A.begin(c.state) && !c.state.rise, 'it cannot be begun before Moonrise');
}
if (process.env.BASE) {
  // the same drives in both builds, compared to the letter
  const old = await import(process.env.BASE + '/js/career.js');
  for (let run = 0; run < RUNS; run++) {
    const a = new Career(null),
      b = new old.Career(null),
      both = (f, why) => ok(same(f(a), f(b)), `${why}: another answer than before`);
    both(c => c.pickStarter('momo'), 'starter');
    for (let i = 0; i < 120; i++) {
      const e = pick(EVENTS),
        r = result(e),
        q = rnd();
      if (q < 0.7) {
        both(c => c.status(e.id), 'status ' + e.id);
        if (a.status(e.id).status !== 'locked')
          both(c => {
            const { note, ...out } = c.ended(e.id, copy(r));
            return out;
          }, 'end ' + e.id);
      } else if (q < 0.9) {
        const t = a.beat();
        both(c => c.beat(), 'beat');
        if (t.scene) both(c => c.sawScene(t.scene, SCENES[t.scene].choose ? 'street' : undefined), 'scene');
        else if (t.job) both(c => c.finishJob(t.job, { won: true, time: 50 }), 'job');
      } else for (const c of [a, b]) c.state.fans += 3000;
      const strip = s => {
        for (const x of Object.values(s.notes || {})) delete x.d;
        for (const x of Object.values(s.cars)) delete x.tale;
        return s;
      };
      ok(same(strip(a.toJSON()), strip(b.toJSON())), `run ${run}: the saves differ after ${e.id}`);
    }
  }
  console.log('compared with', process.env.BASE);
}

// ---------- beginning again ----------
const events = A.storyEvents();
console.log(`${events.length} of ${EVENTS.length} events are the story`);
ok(events.filter(e => e.boss).length === 5 && events.every(e => !e.far && !e.season), 'the story');
for (const [name, make] of Object.entries({
  full: () => veteran(),
  'story only': () => veteran({ all: false }),
  'bar left out': () => veteran({ bar: false }),
  'half the events': () => veteran({ share: 0.4, side: 'street' }),
  'bosses only, no bar': () => veteran({ all: false, bar: false, share: 0 }),
})) {
  let c = reload(make(), name);
  const before = owned(c.state),
    ch = c.chapter(),
    status = Object.fromEntries(EVENTS.map(e => [e.id, c.status(e.id).status])),
    paints = Object.keys(c.state.cars).map(id => copy(c.state.cars[id].look)),
    st = STAMPS ? Object.values(STAMPS).length : 0,
    tokens = c.tokens;
  ok(A.canBegin(c.state) && A.begin(c.state), name + ': cannot begin');
  c = reload(c, name + ' begun');
  ok(same(owned(c.state), before), name + ': beginning again changed something else');
  ok(c.chapter() === ch && c.storyChapter() === 1 && A.round(c.state) === 1, name + ': chapters');
  ok(c.tokens === tokens && c.state.dawn === undefined === (before.dawn === undefined), name + ': tokens');
  ok(!A.canBegin(c.state) && !A.begin(c.state) && A.round(c.state) === 1, name + ': begun twice in one night');
  ok(same(Object.keys(c.state.cars).map(id => c.state.cars[id].look), paints), name + ': paint');
  for (const e of EVENTS) {
    const now = c.status(e.id).status;
    if (A.isStory(e)) ok(now !== 'done' && (now === 'open') === (e.chapter === 1 && !(e.needFans > c.state.fans)), `${name}: ${e.id} is ${now}`);
    else ok(now === status[e.id], `${name}: ${e.id} was ${status[e.id]} and is ${now}`);
  }
  for (const id of Object.keys(CAR_STATS)) if (!CAR_STATS[id].find && !CAR_STATS[id].myth && !c.owns(id)) ok(!/chapter/.test(c.buyCar(id).why || ''), id + ' is locked again');
  // and the second night, reloaded after every event
  let ev0 = c.state.stats.km;
  c.state.stats.km = ev0;
  const golds = copy(c.state.done);
  for (let n = 1; n <= 3; n++) {
    for (let chap = 1; chap <= 5; chap++) {
      play(c, { to: chap, side: n % 2 ? 'street' : 'house', why: `${name}, night ${n + 1}`, share: 0.5 });
      ok(c.storyChapter() === Math.min(5, chap + 1), `${name}: night ${n + 1} is in chapter ${c.storyChapter()} after ${chap}`);
      c = reload(c, `${name}, night ${n + 1}, chapter ${chap}`);
    }
    ok(c.beat().done, name + ': the bar is not done');
    ok(A.finished(c.state) === n && A.paints(c.state).includes(17) && rise.paintsOf(c.state).includes(17), name + ': nights finished');
    ok(A.gifts(c.state).every(k => k === n), name + ': gifts ' + A.gifts(c.state));
    ok(A.dawnDue(c.state), name + ': the ending is not offered');
    A.watched(c.state);
    ok(!A.dawnDue(c.state), name + ': the ending is offered twice');
    for (const id in golds) {
      const a = golds[id],
        b = c.state.done[id];
      ok(b && ['bronze', 'silver', 'gold'].indexOf(b.medal) >= ['bronze', 'silver', 'gold'].indexOf(a.medal), `${id}: a medal went`);
      const e = eventById(id),
        score = e.target;
      ok(!a.best || (score ? b.best >= a.best : b.best > 0 && b.best <= a.best), `${id}: a best went (${a.best} to ${b.best})`);
    }
    ok(c.gift && c.standing() >= 6, name + ': the paint of the bar');
    ok(keeps(before.cars, copy(c.state.cars)), name + ': cars');
    ok(A.begin(c.state), name + ': no next night');
    c = reload(c, `${name}, night ${n + 2} begun`);
    ok(A.finished(c.state) === n && A.gifts(c.state).every(k => k === n), name + ': the prizes go with the next night');
  }
}

// ---------- gold seams: they stay, and no event pays its scars twice ----------
{
  let c = reload(veteran(), 'seams');
  const before = copy(c.state.kintsugi),
    left = c.scars,
    kin = c.seams();
  ok(before.got.length === 3 && left > 0 && kin, 'no seams to test with');
  for (let n = 1; n <= 3; n++) {
    ok(A.begin(c.state), 'night ' + n);
    c = reload(c, 'seams, night ' + (n + 1));
    ok(same(c.state.kintsugi, before) && c.scars === left && same(c.seams(), kin), 'the seams changed with the night');
    ok(c.scarred('race2', hurt(0.5)) === 0 && c.scars === left, 'scars of the same race once more');
    ok(same(c.state.club, { on: 1, trip: 'soft', told: 1 }), 'house mode changed');
    c.state.rise.again.done.final = 'gold';
  }
  ok(c.scarred('race2', hurt(0.9)) === 1 && c.scarred('race2', hurt(0.9)) === 0, 'a worse wreck is worth the difference, once');
  reload(c, 'seams at the end');
}

// ---------- pay, rivals ----------
{
  const c = veteran({ all: false });
  const e = eventById('race2'),
    first = new Career(null);
  first.pickStarter('momo');
  const one = first.finish('race2', { place: 1 });
  let last = one.cash,
    edge = 0;
  for (let n = 1; n <= 6; n++) {
    A.begin(c.state);
    const got = c.finish('race2', { place: 1 }),
      twice = c.finish('race2', { place: 1 });
    ok(got.first && got.cash >= last && got.cash === Math.round((e.reward.cash * (1 + 0.25 * Math.min(4, n))) / 1000) * 1000, `night ${n + 1} pays ${got.cash}`);
    ok(twice.cash < got.cash / 2 && !twice.first, 'the full sum twice in a night');
    const k = A.edge(c.state, e);
    ok(n <= 4 ? k > edge : k === edge, 'rivals grow until the fifth night');
    ok(A.edge(c.state, { ...e }) === 0 && A.edge(c.state, { ...e, id: 'rematch-duel' }) === 0 && A.edge(c.state, eventById('hot1')) === 0, 'only the story is harder');
    last = got.cash;
    edge = k;
    c.state.rise.again.done.final = 'gold';
  }
  console.log(`race2 pays ${one.cash}, later up to ${last}; rivals up to ${(edge * 100).toFixed(1)}%`);
  const p = A.perks(c.state);
  ok(Object.keys(p).length === 5 && p.cash === 0.06, 'gifts give ' + JSON.stringify(p));
  const saved = c.toJSON(),
    n = c.state.rise.again.n;
  c.state.rise.again.n = A.MOST;
  ok(!A.begin(c.state) && A.nightName(12).jp === '13夜目', 'the last night');
  ok(keeps(saved, saved) && n === 6, 'nights');
}

// ---------- broken saves ----------
const good = (() => {
  const c = veteran();
  A.begin(c.state);
  play(c, { to: 2, why: 'good' });
  return c.toJSON();
})();
for (const a of [1, 'x', [], {}, null, { n: 0 }, { n: -3 }, { n: 1.5 }, { n: '2' }, { n: NaN }]) {
  const c = new Career({ ...copy(good), rise: { again: a } });
  ok(!c.state.rise && A.round(c.state) === 0 && c.chapter() === 5 && Object.keys(c.state.done).length === Object.keys(good.done).length, 'rubbish: ' + JSON.stringify(a));
}
for (const a of [
  { n: 1 },
  { n: 1, done: 7, story: 'x', jobs: [] },
  { n: 2, done: { nobody: 'gold', race2: 'tin', __proto__: { a: 1 }, constructor: 'gold', hot1: 'gold' }, story: { step: 99, side: 'x' }, jobs: { a: 1, names: -4 }, end: 40 },
  { n: 1e9, done: { race2: 'gold' }, story: { step: 14, side: 'house' } },
]) {
  let c;
  try {
    c = new Career({ ...copy(good), rise: { again: a } });
  } catch (e) {
    ok(false, 'threw: ' + JSON.stringify(a) + e.message);
    continue;
  }
  ok(A.round(c.state) >= 1 && c.storyChapter() === 1 && c.story.step <= 7 && reads(c.toJSON()), 'broken: ' + JSON.stringify(a) + JSON.stringify(c.state.rise));
  ok(same(owned(c.state), owned(new Career({ ...copy(good), rise: {} }).state)), 'broken: something else changed');
  ok(c.now('hot1') === c.state.done.hot1, 'a side event in the book');
}
{
  // only a second book is left of everything
  const c = new Career({ cars: { momo: {} }, rise: { again: { n: 1, done: { race2: 'gold' } } } });
  ok(c.state.done.final && c.state.done.race2 && A.round(c.state) === 1 && reads(c.toJSON()), 'half a save');
}
// what an older copy of the game makes of it: it must refuse it, or keep all but the second book
if (process.env.BASE) {
  const { Career: Old } = await import(process.env.BASE + '/js/career.js');
  const n = new Old(copy(good)).toJSON();
  ok(!keeps(good, n), 'an older copy would send a night back without its second book');
  const { rise: _, ...rest } = copy(good);
  ok(keeps(rest, n), 'an older copy loses more than the second book');
}

// ---------- random lives, a reload after each step ----------
for (let run = 0; run < RUNS; run++) {
  let c = veteran({ all: rnd() < 0.5, bar: rnd() < 0.6, share: rnd(), side: pick(['house', 'street']) }),
    top = owned(c.state);
  for (let i = 0; i < 60; i++) {
    const q = rnd();
    if (q < 0.1) A.begin(c.state);
    else if (q < 0.75) {
      const open = EVENTS.filter(e => A.isStory(e) && c.status(e.id).status !== 'locked'),
        e = open.filter(x => x.boss && !c.now(x.id))[0] && rnd() < 0.5 ? open.find(x => x.boss && !c.now(x.id)) : pick(open);
      c.ended(e.id, rnd() < 0.2 ? { won: false } : result(e));
    } else {
      const b = c.beat();
      if (!b.done && !b.wait) b.scene ? c.sawScene(b.scene, SCENES[b.scene].choose ? pick(['house', 'street']) : undefined) : c.finishJob(b.job, { won: rnd() < 0.8, time: 40 + rnd() * 50 });
    }
    c = reload(c, `run ${run}.${i}`);
    const now = owned(c.state);
    ok(now.cash >= top.cash && now.fans >= top.fans && Object.keys(now.done).length >= Object.keys(top.done).length, `run ${run}.${i}: less than before`);
    ok(now.story.step >= top.story.step && c.standing() >= 0, `run ${run}.${i}: the bar went back`);
    top = now;
  }
}

// ---------- one save on every device ----------
function hub() {
  let file = null,
    n = 0;
  const answer = (status, json) => ({ status, json: async () => json, headers: { get: () => null } });
  return {
    get save() {
      return file && JSON.parse(fromBase64(file.content)).save;
    },
    fetch: async (url, o = {}) => {
      if (!url.includes('/contents/')) return answer(200, { private: true });
      if (o.method !== 'PUT') return file ? answer(200, { ...file, encoding: 'base64' }) : answer(404, {});
      const b = JSON.parse(o.body);
      if ((file?.sha || undefined) !== b.sha) return answer(409, {});
      file = { sha: 'v' + ++n, content: b.content };
      return answer(200, { content: { sha: file.sha } });
    },
  };
}
function device(net) {
  const box = new Map(),
    store = { get: k => box.get(k) ?? null, set: (k, v) => box.set(k, v), remove: k => box.delete(k) };
  let local = null,
    clock = 1e6;
  const d = {
    asked: 0,
    store,
    get local() {
      return local;
    },
    put: state => (local = { ...copy(state), name: 'A', at: ++clock, ...(local?.from && { from: local.from }) }),
    career: () => new Career(copy(bare(local))),
  };
  d.sync = createSync({
    fetch: net.fetch,
    store,
    local: () => local,
    stored: () => local,
    mark: from => (local = { ...local, from }),
    adopt: (s, from) => ((local = { ...copy(s), from }), true),
    playing: () => false,
    ask: async () => (d.asked++, 'here'),
    reads,
    now: () => (clock += 1e5),
    later: () => 0,
    cancel: () => {},
  });
  store.set('mayonaka.sync', JSON.stringify({ repo: 'a/b', key: 'k' }));
  return d;
}
{
  const net = hub(),
    a = device(net),
    b = device(net);
  const c = veteran();
  a.put(c.state);
  ok((await a.sync.now()) === 'ok' && (await b.sync.now()) === 'ok' && hash(b.local) === hash(a.local), 'both devices have the first night');
  const old = copy(a.local);
  // begun on one, the other is behind: it takes the second night without asking, and not the other way about
  A.begin(c.state);
  a.put(c.state);
  ok((await a.sync.now()) === 'ok' && A.round(net.save) === 1, 'the second night was not sent');
  ok((await b.sync.now()) === 'ok' && A.round(b.local) === 1 && !b.asked, 'the device behind did not take it');
  ok((await a.sync.now()) === 'ok' && A.round(a.local) === 1 && !a.asked, 'the first night came back');
  // played on the second, back on the first
  const p = b.career();
  play(p, { to: 2, why: 'device b' });
  b.put(p.state);
  await b.sync.now();
  ok((await a.sync.now()) === 'ok' && A.round(a.local) === 1 && a.career().storyChapter() === 3 && !a.asked, 'going on elsewhere');
  // the copy brought back on one: the other follows, still without a question
  const back = createBackups(b.store);
  ok(back.add(bare(b.local), 'choice') && back.list().length, 'a copy is kept');
  b.put(new Career(copy(bare(old))).state);
  ok((await b.sync.now()) === 'ok' && A.round(net.save) === 0, 'the copy brought back was not sent');
  ok((await a.sync.now()) === 'ok' && A.round(a.local) === 0 && !a.asked, 'the other device did not follow');
  // both went on: one began a night, the other drove in the first. It asks, and whatever is not chosen is kept
  const x = a.career(),
    y = b.career();
  A.begin(x.state);
  a.put(x.state);
  y.state.cash += 5;
  b.put(y.state);
  await b.sync.now();
  await a.sync.now();
  ok(a.asked === 1 && A.round(net.save) === 1 && a.sync.backups.list().some(q => A.round(q.save) === 0), 'two different saves: asked, and the other kept');
  ok(decide({ ...bare(b.local), from: b.local.from }, { save: net.save, h: hash(net.save), sha: 'q', past: [] }, 'a/b') === 'ask', 'nothing is taken unasked that did not grow from this');
}

// ---------- words ----------
for (const id of Object.keys(A.OPENERS)) ok(SCENES[id], 'no such scene: ' + id);
ok(chain('house').concat(chain('street')).every(b => !b.scene || A.OPENERS[b.scene]), 'a scene without its line');
{
  const c = veteran({ all: false }),
    lines = [];
  for (let n = 1; n <= 3; n++) {
    A.begin(c.state);
    for (const g of A.GIFTS) {
      const e = eventById(g.ev);
      ok(e.boss && e.rivals[0] === g.who && RIVALS[g.who], g.ev);
      lines.push(A.said(c.state, e, 0), A.said(c.state, e, 1));
    }
    c.state.rise.again.done.final = 'gold';
  }
  lines.push(...Object.values(A.OPENERS).map(l => l[1]), ...A.GIFTS.map(g => g.text), ...A.GIFTS.map(g => A.blurb(c.state, eventById(g.ev))));
  for (const l of lines) ok(l && !/[—–]/.test(l) && l === l.trim() && /[.?!]$/.test(l) && l.length < 130, 'line: ' + l);
  ok(new Set(lines).size === lines.length, 'a line said twice');
}
console.log(`${checks} checks, ${bad} bad`);
process.exit(bad ? 1 : 0);
