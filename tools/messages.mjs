// node tools/messages.mjs [SEEDS] : messages from rivals and rematches, without a browser. Every rival has every message;
// random careers of 300 km and more: pacing holds, never more than two offers, three rematches at most, money within limits,
// saves come back as they were and broken ones never break the save. Exits with 1.
import { isDeepStrictEqual } from 'util';
import { CAR_STATS, Career, RIVALS } from '../js/career.js';
import * as M from '../js/messages.js';

let bad = 0;
const ok = (v, what) => {
  if (!v) {
    bad++;
    if (bad < 30) console.log('FAIL ' + what);
  }
  return v;
};
const ids = Object.keys(RIVALS).filter(id => RIVALS[id].crew !== 'Zero Hour' && !CAR_STATS[RIVALS[id].car].myth); // who never ring

// ---------- the words ----------
let count = 0;
for (const id of ids) {
  const t = M.TEXT[id];
  ok(t, `${id} has texts`);
  ok(M.PLACE[id], `${id} has a place`);
  for (const k of M.KINDS) ok(t?.[k]?.length >= 1, `${id}.${k}`);
  for (const k of M.KINDS) {
    const m = { r: id, k, o: k === 'end' ? 0 : 1 },
      lines = M.lines(m);
    ok(lines.length >= 1 && lines.length <= 3, `${id}.${k}: ${lines.length} lines`);
    for (const line of t[k]) {
      count++;
      ok(line.length <= 80, `${id}.${k} is long (${line.length}): ${line}`);
      ok(!/[—–]/.test(line) && line === line.trim() && /[.?!]$/.test(line), `${id}.${k} punctuation: ${line}`);
    }
  }
  const e = M.raceFor(id, 0);
  ok(e.type === 'duel' && e.rivals[0] === id && e.dist > 2500 && e.mail === 1 && !e.says, `${id} race`);
  ok(M.placeName(id) && M.distance(id) > 0, `${id} place`);
  for (let l = 0; l < M.WINS; l++) ok(M.prize(id, l).cash > 0 && M.prize(id, l).fans > 0, `${id} prize ${l}`);
  ok(M.prize(id, 1).cash < M.prize(id, 0).cash && M.prize(id, 2).cash < M.prize(id, 0).cash, `${id}: later ones pay less`);
  ok(M.chapterOf(id) >= 1 && M.chapterOf(id) <= 4, `${id} chapter`);
}
ok(Object.keys(M.TEXT).length === ids.length, 'no texts for strangers');
const all = ids.flatMap(id => Object.values(M.TEXT[id]).flat());
ok(new Set(all).size === all.length, 'no line said twice');
console.log(`${ids.length} rivals, ${count} lines`);

// ---------- saves ----------
const fresh = new Career(null),
  old = { cash: 5, cars: { momo: {} }, current: 'momo', stats: { km: 12 } },
  before = JSON.stringify(new Career(old).toJSON());
ok(!('mail' in fresh.toJSON()) && !('mail' in JSON.parse(before)), 'no mail until there is some');
for (const broken of [1, 'x', [], {}, null, { box: 7, due: 'a', r: [] }, { box: [null, 1, { r: 'nobody', k: 'beat', n: 1 }] }, { r: { toString: [1, 1] } }, { box: [{ r: '__proto__', k: 'beat', n: 1 }] }, { n: NaN, s: -4, km: 'far', box: [{ r: 'riku', k: 'constructor', n: 1 }] }]) {
  let c;
  try {
    c = new Career({ ...old, mail: broken });
  } catch (e) {
    ok(false, `broken save threw: ${JSON.stringify(broken)} ${e.message}`);
    continue;
  }
  ok(JSON.stringify(c.toJSON()) === before, `broken mail ${JSON.stringify(broken)} is dropped and nothing else changes`);
}
{
  const box = Array.from({ length: 40 }, (_, i) => ({ r: ids[i % 3], k: 'beat', n: i + 1, o: 1, u: 1 })),
    c = new Career({ ...old, mail: { r: { riku: [99, 99] }, box, due: Array(50).fill({ r: 'sayo', k: 'ask', km: 1e9 }), km: 1e9, s: 1e9 } });
  const m = c.state.mail;
  ok(m.box.length <= M.KEEP && M.offers(c.state).length <= M.OFFERS, 'too much is cut down');
  ok(new Set(M.offers(c.state).map(x => x.r)).size === M.offers(c.state).length, 'one offer each');
  ok(M.won(c.state, 'riku') === M.WINS && !M.offerFrom(c.state, 'riku'), 'nothing on offer once the story is told');
  ok(m.due.length === 1 && m.km <= 12 && m.s <= M.GAP_S, 'numbers within limits');
}

// ---------- random careers ----------
const SEEDS = +process.argv[2] || 400,
  total = { messages: 0, rematches: 0, ends: 0, km: 0, declined: 0, most: 0 };
let longest = 0;
for (let seed = 1; seed <= SEEDS; seed++) {
  let r = seed;
  const rnd = () => ((r = (r * 48271) % 2147483647), r / 2147483647);
  let c = new Career({ cash: 0, fans: 0, cars: { momo: {} }, current: 'momo' });
  const eager = 0.3 + rnd() * 0.7,
    skill = 0.3 + rnd() * 0.7,
    pool = ids.slice(0, 1 + Math.floor(rnd() * ids.length)),
    goal = 300 + rnd() * 200;
  let t = 0,
    lastT = null,
    lastKm = null,
    money = 0,
    fans = 0;
  const wins = {},
    got = {};
  while (c.state.stats.km < goal) {
    const s = c.state;
    // a stretch of driving, at anything from a crawl to flat out
    const kmh = 40 + rnd() * 220,
      secs = 20 + rnd() * 200;
    for (let i = 0; i < secs; i += 5) {
      s.stats.km += (kmh / 3600) * 5;
      t += 5;
      M.drove(s, 5);
      const before = s.mail?.n,
        m = M.deliver(s);
      if (!m) continue;
      ok(m.n === before + 1, 'numbered in turn');
      if (lastT != null) ok(t - lastT >= M.GAP_S && s.stats.km - lastKm >= M.GAP_KM - 1e-9, `seed ${seed}: too soon, ${t - lastT} s ${s.stats.km - lastKm} km`);
      lastT = t;
      lastKm = s.stats.km;
      total.messages++;
      (got[m.r] ||= new Set()).add(m.k);
    }
    ok(M.offers(s).length <= M.OFFERS, `seed ${seed}: ${M.offers(s).length} offers`);
    ok(new Set(M.offers(s).map(x => x.r)).size === M.offers(s).length, `seed ${seed}: two offers from one`);
    ok((s.mail?.box.length || 0) <= M.KEEP, 'box');
    const roll = rnd();
    if (roll < 0.45) {
      const who = [...pool].sort(() => rnd() - 0.5).slice(0, rnd() < 0.6 ? 1 : 3);
      M.raced(s, who, rnd() < skill);
    } else if (roll < 0.45 + 0.4 * eager) {
      const open = M.offers(s);
      if (!open.length) continue;
      const o = open[Math.floor(rnd() * open.length)];
      if (rnd() < 0.12) {
        ok(M.decline(s, o.n) && !M.decline(s, o.n), 'declined once');
        total.declined++;
        continue;
      }
      const cash = s.cash,
        f = s.fans,
        win = rnd() < skill,
        level = M.won(s, o.r),
        out = M.result(s, o.r, win);
      if (win) {
        const pay = M.prize(o.r, level);
        ok(s.cash - cash === pay.cash && s.fans - f === pay.fans && out.cash === pay.cash, `seed ${seed}: paid what was said`);
        money += pay.cash;
        fans += pay.fans;
        wins[o.r] = (wins[o.r] || 0) + 1;
        ok(wins[o.r] <= M.WINS, `seed ${seed}: ${wins[o.r]} rematches won against ${o.r}`);
        total.rematches++;
        if (out.last) total.ends++;
      } else {
        ok(s.cash === cash && s.fans === f && M.offerFrom(s, o.r), 'losing costs nothing and the offer stays');
      }
    } else if (roll > 0.97) M.read(s);
    if (rnd() < 0.05) {
      // the game is closed and opened again
      const json = JSON.stringify(c.toJSON()),
        was = c.toJSON().mail;
      c = new Career(json);
      ok(isDeepStrictEqual(c.toJSON().mail, was), `seed ${seed}: the machine comes back as it was ${JSON.stringify(was)} ${JSON.stringify(c.toJSON().mail)}`);
    }
  }
  ok(c.state.cash === money && c.state.fans === fans, `seed ${seed}: money adds up`);
  // the most rematches can ever pay, all rivals together
  const max = ids.reduce((a, id) => a + [0, 1, 2].reduce((b, l) => b + M.prize(id, l).cash, 0), 0);
  ok(money <= max, 'within limits');
  total.most = Math.max(total.most, money);
  total.km += c.state.stats.km;
  longest = Math.max(longest, JSON.stringify(c.state.mail || {}).length);
}
const most = ids.reduce((a, id) => a + [0, 1, 2].reduce((b, l) => b + M.prize(id, l).cash, 0), 0);
console.log(
  `${SEEDS} careers, ${Math.round(total.km / SEEDS)} km each: ${(total.messages / SEEDS).toFixed(1)} messages, ${(total.rematches / SEEDS).toFixed(1)} rematches won, ${(total.ends / SEEDS).toFixed(1)} stories finished, ${total.declined} declined`,
);
console.log(`all rematches together pay ¥${most.toLocaleString('en-US')}; the richest career took ¥${total.most.toLocaleString('en-US')}; the save grows by ${longest} bytes at most`);
// a career that keeps at one rival hears the whole story
{
  const c = new Career(null),
    s = c.state,
    heard = [];
  M.raced(s, ['mari'], true);
  for (let i = 0; i < 400 && M.won(s, 'mari') < M.WINS; i++) {
    s.stats.km += 7;
    M.drove(s, 300);
    const m = M.deliver(s);
    if (!m) continue;
    heard.push(m.k);
    if (m.k === 'later') M.raced(s, ['mari'], false);
    if (heard.includes('lost') && M.offerFrom(s, 'mari')) M.result(s, 'mari', true);
  }
  for (let i = 0; i < 5; i++) {
    s.stats.km += 30;
    M.drove(s, 300);
    const m = M.deliver(s);
    if (m) heard.push(m.k);
  }
  console.log('one story: ' + heard.join(' '));
  for (const k of ['beat', 'later', 'lost', 'w1', 'w2', 'end']) ok(heard.includes(k), 'the story has ' + k);
  ok(heard.at(-1) === 'end' && !M.offers(s).length, 'and ends');
}
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
