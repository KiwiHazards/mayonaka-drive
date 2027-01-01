// node tools/hotrace.mjs : the hot pursuit races (js/hotrace.js) as data and rules, without a browser. Exits with 1.
//   the six events: at the end, for nothing but themselves, chapters 2 to 5, their road blocks on straight road of a district, on both kinds of road
//   the gaps: every car that can be bought fits through each, the two cars leave no other way, nothing over the edge of the road
//   heat, whom the police go for, how far the field follows you; the words; every car's bounty and the save
import { EVENTS, RIVALS, Career } from '../js/career.js';
import { HULL } from '../js/crash.js';
import { BUY_IDS } from '../js/carlist.js';
import * as H from '../js/hotrace.js';
import * as W from '../js/wanted.js';
import { reads } from '../js/readable.js';
import { profile } from '../js/drive.js';
let bad = 0,
  n = 0;
const ok = (v, what) => (n++, v || (bad++, console.log('FAIL', what)));
const hot = EVENTS.filter(e => e.hot && !e.hot.hill), // the loop's
  hill = EVENTS.filter(e => e.hot?.hill); // the mountain pass: js/passchase.js

// ---------- the events ----------
ok(hot.length === 6, 'six of them');
ok(hot.every(e => e.type === 'race' && e.beside && e.late && !e.boss && !e.road && !e.closed), 'loop races, beside the story and late');
ok(hot.map(e => e.chapter).join() === '2,3,3,4,4,5', 'chapters 2 to 5');
ok(EVENTS.findLastIndex(e => e.hot) < EVENTS.findIndex(e => e.only && EVENTS.indexOf(e) > EVENTS.findIndex(x => x.hot)), 'before the events for one car');
const LEN = [2220, 2520, 2580],
  OFF = [0, 1920, 4140],
  LOOP = 6420,
  where = g => {
    g = ((g % LOOP) + LOOP) % LOOP;
    const di = g < OFF[1] ? 0 : g < OFF[2] ? 1 : 2;
    return [di, g - OFF[di] + 150];
  };
for (const e of hot) {
  const h = e.hot,
    dist = e.dist || e.laps * LOOP,
    g0 = OFF[e.di] + e.s - 150;
  ok(e.rivals.length >= 4 && e.rivals.length <= 6 && e.rivals.every(r => RIVALS[r]), e.id + ' four to six rivals');
  ok(h.blocks.length >= 2 && h.blocks.length <= 4, e.id + ' two to four road blocks');
  ok(h.heat[0] >= 1 && h.heat[1] <= 5 && h.heat[0] <= h.heat[1], e.id + ' heat');
  ok(!h.blocks.some(b => b.spikes) === e.chapter < 4, e.id + ' spikes from chapter 4');
  ok(!!h.tool === e.chapter > 2 && (!h.tool || e.rivals.includes(h.tool.who)), e.id + ' one rival with a tool from chapter 3');
  let last = h.from;
  h.blocks.forEach((b, i) => {
    const [di, s] = where(g0 + b.at);
    ok(b.at - last > 600, `${e.id} block ${i + 1}: 600 m after what came before (${b.at - last})`);
    ok(s > 350 && s < LEN[di] - 350, `${e.id} block ${i + 1}: clear of the tunnels (district ${di}, ${s.toFixed(0)} m)`);
    ok(b.at < dist - 500, `${e.id} block ${i + 1}: well before the finish`);
    ok(!i || b.side !== h.blocks[i - 1].side, `${e.id} block ${i + 1}: the gap is somewhere else than last time`);
    last = b.at;
  });
  ok(H.heatAt(h, h.from, dist) === h.heat[0] && H.heatAt(h, dist - 100, dist) === h.heat[1], e.id + ' heat goes from the first to the last');
}
// they hold no car back from a sale or a stake
{
  const { onlyCarFor } = await import('../js/slips.js'),
    c = new Career({ cash: 5e6, fans: 60000, current: 'raiden', cars: { raiden: {}, tsubame: {} }, done: Object.fromEntries(EVENTS.filter(e => !e.hot).map(e => [e.id, { medal: 'gold', best: 100 }])) });
  ok(!onlyCarFor(c, 'tsubame') && !onlyCarFor(c, 'raiden'), 'no car is kept for a hot pursuit race');
}
// where the gaps are from one go to the next
for (const e of hot) {
  const was = e.hot.blocks.map(() => new Set());
  for (let n = 0; n < 6; n++) {
    const s = H.sides(e.hot.blocks, n),
      before = n && H.sides(e.hot.blocks, n - 1);
    ok(
      s.every((x, i) => [-1, 0, 1].includes(x) && !(x === 0 && e.hot.blocks[i].spikes)),
      e.id + ' sides are sides',
    );
    if (!n) ok(s.join() === e.hot.blocks.map(b => b.side).join(), e.id + ' the first time as written');
    else ok(s.filter((x, i) => x !== before[i]).length >= Math.ceil(s.length / 2), `${e.id} go ${n + 1}: somewhere else than last time (${before} then ${s})`);
    for (let i = 1; i < s.length; i++) ok(s[i] !== s[i - 1] || e.hot.blocks[i].spikes, `${e.id} go ${n + 1}: not twice running (${s})`);
    s.forEach((x, i) => was[i].add(x));
  }
  ok(
    was.every((x, i) => x.size === (e.hot.blocks[i].spikes ? 2 : 3)),
    e.id + ' every side in time',
  );
}
// every block's gap, on both widths of road
const widest = Math.max(...BUY_IDS.map(id => HULL[id][1]));
for (const half of [7.75, 8.15])
  for (const side of [-1, 0, 1])
    for (const spikes of [false, true]) {
      if (spikes && !side) continue;
      const q = H.layout({ side, spikes }, half),
        w = H.across(HULL.Patrol),
        name = `half ${half}, side ${side}${spikes ? ', spikes' : ''}`,
        inside = (g, l) => Math.abs(l - g.lat) <= g.wide / 2 + 1e-6;
      ok(q.gap.wide >= widest + 0.35, `${name}: the widest car fits (${q.gap.wide} for ${widest})`);
      ok(q.gap.wide >= (spikes ? 1.15 : 1.5) * 1.85, name + ': as wide as promised');
      ok(q.cars.every(c => Math.abs(c) + w / 2 <= half + 0.05), name + ': no police car in the wall');
      ok(Math.abs(q.cars[0] - q.cars[1]) >= w - 0.01, name + ': the two cars are not in each other');
      ok(!spikes === !q.easy, name + ': an easy gap only with spikes');
      ok(!spikes || q.easy.wide > q.gap.wide, name + ': the easy one is wider');
      let free = 0,
        most = 0;
      for (let l = -half; l <= half; l += 0.01) {
        const blocked = q.cars.some(c => Math.abs(l - c) < w / 2);
        if (!blocked && !inside(q.gap, l) && !(q.easy && inside(q.easy, l))) most = Math.max(most, (free += 0.01));
        else free = 0;
      }
      ok(most < 1.6, `${name}: no third way (${most.toFixed(2)} m)`);
      ok(H.words({ side, spikes }).length <= 34, name + ': words fit a phone');
    }
// ---------- rules ----------
ok(H.cost(5, 0, false) < H.cost(5, 1, false) && H.cost(40, 0, false) > H.cost(5, 0, false), 'they spread over the field, nearest first');
ok(H.cost(5, 0, false, true) > H.cost(60, 0, false), 'a jammer sends them to somebody else');
ok(H.band(300, 0.9) < H.band(0, 0.9) && H.band(5000, 0.9) === 0.4 && hot.every(e => e.hot.own >= 0.5 && H.band(-500, e.hot.own) <= 1.03), 'the field waits for you, and never drives faster than it can');
for (let h = 1; h <= 5; h++) ok(H.CREW[h].length <= 4 && H.CREW[h].every(k => k >= 0 && k < 3), 'crew at heat ' + h);
// ---------- the chase down the mountain pass ----------
{
  const P = await import('../js/passroad.js'),
    PC = await import('../js/passchase.js'),
    { HULL } = await import('../js/crash.js'),
    { GUTTERS } = await import('../js/gutter.js');
  ok(hill.map(e => e.hot.hill).join() === 'down,race', 'the chase, and the race down');
  for (const e of hill) {
    const h = e.hot,
      dir = e.dir,
      from = 3274,
      all = new Career({ cash: 5e6, fans: 60000, current: 'raiden', cars: { raiden: {}, tsubame: {} }, done: Object.fromEntries(EVENTS.map(x => [x.id, { medal: 'gold', best: 1 }])) });
    ok(e.beside && e.late && e.closed && !e.boss && !e.only && EVENTS.indexOf(e) < EVENTS.findIndex(x => x.only && EVENTS.indexOf(x) > EVENTS.indexOf(hot[0])), `${e.id}: beside the story, late, no traffic, before the events for one car`);
    ok(h.from > 0 && h.from < 60 && dir === -1, `${e.id}: they wake as you leave`);
    const like = EVENTS.filter(x => !x.hot && !x.late && x.chapter === e.chapter).map(x => x.reward.cash);
    ok(e.reward.cash >= Math.min(...like) && e.reward.cash <= 1.25 * Math.max(...like), `${e.id} pays as its chapter (${e.reward.cash} beside ${Math.min(...like)} to ${Math.max(...like)})`);
    for (const { at } of h.blocks) {
      const s = from + dir * at,
        q = PC.block(s, dir);
      ok(!P.HAIRPINS.some(([, , a, b]) => s > a - 40 && s < b + 30) && PC.straight(s - 30 * dir, dir, 60), `block at ${s}: on straight road, clear of the hairpins`);
      ok(Math.sign(q.gap.lat) === PC.valley(s) && P.walled(s, -PC.valley(s)) > 0.5, `block at ${s}: the gap is on the valley side`);
      const edge = P.half(s, PC.valley(s));
      ok(Math.abs(q.gap.lat) + q.gap.wide / 2 <= edge + 0.01, `block at ${s}: the gap ends at the rail`);
      const wide = Math.max(...Object.keys(HULL).filter(k => k[0] === k[0].toLowerCase()).map(k => HULL[k][1]));
      ok(q.gap.wide - wide > 0.8, `block at ${s}: ${(q.gap.wide - wide).toFixed(2)} m to spare for the widest car anybody can enter`);
    }
    for (const [s, lat] of PC.WAITS) ok(s > P.PLACE.park[0] && s < P.PLACE.park[1] && Math.abs(lat) > 8 && Math.abs(lat) + 2.6 < P.half(s, Math.sign(lat)), `waiting at ${s}, ${lat}: inside the car park, off the road`);
    ok(all.eligible(e.id).ok, `${e.id} opens`);
    if (e.type === 'time') {
      const g = all.grades(e);
      ok(g.length === 3 && g[0] < g[1] && g[1] < g[2], `${e.id}: three times ${g}`);
    } else {
      const down = hill.find(x => x.type === 'time');
      ok(e.chapter === 5 && e.rivals.length === 2 && e.reward.cash > down.reward.cash && e.reward.fans > down.reward.fans, `${e.id}: two rivals, and pays above ${down.id}`);
      ok(h.own > 0.5 && h.own < 1.2, `${e.id}: the rivals' pace ${h.own}`);
    }
  }
  ok(GUTTERS.length === 6 && [1, -1].every(d => GUTTERS.every(g => PC.valley(g.from) !== 0 || d)), 'six drains');
}
// ---------- pay and the save ----------
{
  const C = new Career(null),
    was = C.chapter();
  for (const e of hot) {
    const like = EVENTS.filter(x => x.type === 'race' && !x.hot && !x.road && x.chapter === e.chapter).map(x => x.reward.cash);
    ok(e.reward.cash >= Math.min(...like) && e.reward.cash <= 1.25 * Math.max(...like), `${e.id} pays as a race of its chapter (${e.reward.cash} beside ${like})`);
  }
  const r = { t: 180, top: 60, out: 2, blocks: 3, spikes: 0, cost: 1e6, heat: 4, how: 'away' };
  ok(W.counts('away', false) && !W.counts('caught', false) && !W.counts('away', true), 'a bounty for getting away, none when caught');
  const b = C.bounty(r, 24323);
  ok(b.b > 0 && reads(C.toJSON()), 'the bounty is in the save, and it can be read back');
  ok(was >= 1, 'chapter');
}
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
