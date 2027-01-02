// node tools/patrol.mjs : the hot pursuit pack without a browser: its events, the tools from the bar, saves good and broken. Exits with 1.
import { Career, EVENTS, RIVALS } from '../js/career.js';
import { TOOLS, SHELF, POLICE, cleanTools } from '../js/toolbox.js';
import { ROAD, RING, route } from '../js/net.js';
import * as F from '../js/force.js';
import * as dawn from '../js/dawn.js';
// metres round the ring, as js/campaign.js counts them (`G`, `where`)
const LEN = RING.map(r => ROAD[r].len - 300),
  LOOP = LEN.reduce((a, x) => a + x, 0),
  gOf = (di, s) => LEN.slice(0, di).reduce((a, x) => a + x, 0) + s - 150;
const where = g => {
  g = ((g % LOOP) + LOOP) % LOOP;
  let i = 0;
  while (g >= LEN[i]) g -= LEN[i++];
  return [i, g + 150, ROAD[RING[i]].len];
};
let bad = 0;
const ok = (what, v, more = '') => {
  if (!v) bad++;
  console.log(`${v ? 'ok ' : 'BAD'} ${what} ${more}`);
};
// the pack is the first seven events with `late`; many later packs carry the mark too
const late = EVENTS.filter(e => e.late).slice(0, 7),
  old = EVENTS.filter(e => !e.late),
  patrols = late.filter(e => e.type === 'patrol');
ok('seven, one after another', late.length === 7 && patrols.length === 4 && EVENTS.indexOf(late[6]) - EVENTS.indexOf(late[0]) === 6, late.map(e => e.id).join(' '));
for (const e of late) {
  const least = Math.min(...old.filter(x => x.chapter === e.chapter).map(x => x.reward.cash));
  ok(`${e.id} pays no less than its chapter`, e.reward.cash >= least, `${e.reward.cash} of ${least}`);
  if (e.road && e.road !== 'pass') ok(`${e.id} starts clear of crossings`, ROAD[e.road].cross.every(c => Math.abs(c.s - e.s) > 24) && (e.type !== 'patrol' || ROAD[e.road].len - e.s > 150));
}
for (const e of patrols) ok(`${e.id} times`, e.times[0] < e.times[1] && e.times[1] < e.times[2] && e.runners.length <= 4 && new Set(e.runners).size === e.runners.length);
ok('one to four racers', patrols.map(e => e.runners.length).join() === '1,2,3,4');
ok('three tools for a racer, five for the police', SHELF.length === 3 && POLICE.length === 5 && Object.values(TOOLS).every(t => t.cool > t.time));
// needed for nothing: every chapter opens without them
const c = new Career();
c.pickStarter('tsubame');
c.state.fans = 1e6;
for (const e of old) c.state.done[e.id] = { medal: 'gold', best: 60 };
ok('chapter 5 without them', c.chapter() === 5);
for (const e of old) (c.state.dawn ||= {})[e.id] = 1;
ok('the dawn title without them', dawn.all(c.state, EVENTS));
// medals and money
const a = new Career();
a.pickStarter('tsubame');
a.state.fans = 1e6;
a.state.done = { hello: { medal: 'gold', best: 1 }, boss1: { medal: 'gold', best: 1 } };
const e = patrols[0],
  t = e.times;
ok('bronze', a.finish(e.id, { time: t[2] - 1, won: true }).medal === 'bronze');
ok('gold', a.finish(e.id, { time: t[0] - 1, won: true }).medal === 'gold');
ok('lost pays nothing', a.finish(e.id, { time: 20, won: false }).cash === 0);
// tools
const s = new Career();
ok('nothing saved before the first', !('tools' in s.state));
s.state.cash = 1e6;
ok('too dear', !s.buyTool('pulse').ok || s.state.cash === 1e6 - TOOLS.pulse.price);
s.state.cash = 5e6;
for (const id of SHELF) s.buyTool(id);
const cash = s.state.cash;
ok('not twice', !s.buyTool('jammer').ok && s.state.cash === cash);
ok('police tools are not for sale', !s.buyTool('spikes').ok);
const again = new Career(JSON.parse(JSON.stringify(s.state)));
ok('kept', ['own', 'carry'].every(k => [...again.state.tools[k]].sort().join() === [...s.state.tools[k]].sort().join()), JSON.stringify(again.state.tools));
for (const x of [null, 3, 'a', [], {}, { own: 'jammer' }, { own: ['spikes', 'x', null] }, { own: ['decoy'], carry: ['pulse', 'decoy', 'decoy', 7] }, { own: ['decoy', 'decoy'], carry: 5 }]) {
  const v = cleanTools(x),
    k = new Career({ ...JSON.parse(JSON.stringify(s.state)), tools: x });
  const fine = q => !q || (q.own.length && q.own.every(i => SHELF.includes(i)) && new Set(q.own).size === q.own.length && q.carry.length <= 2 && q.carry.every(i => q.own.includes(i)));
  ok('broken save: ' + JSON.stringify(x), fine(v) && fine(k.state.tools) && k.state.cash === s.state.cash, JSON.stringify(v));
}
// ---------- the second pack, for the police side (task 54, part F) ----------
const duty = EVENTS.filter(e => e.duty),
  every = EVENTS.filter(e => e.type === 'patrol'),
  kinds = { lone: 4, call: 4, join: 3 };
ok('eleven more, one after another, before the cars with an event of their own', duty.length === 11 && EVENTS.indexOf(duty[10]) - EVENTS.indexOf(duty[0]) === 10 && EVENTS.slice(EVENTS.indexOf(duty[10]) + 1).every(e => e.only || e.grand || e.typhoon || e.far || e.least === 'YY'));
ok('four, four and three', Object.entries(kinds).every(([k, n]) => duty.filter(e => e.duty === k).length === n));
ok('they count for nothing', duty.every(e => e.late && e.beside && e.type === 'patrol' && !e.boss));
ok('the first patrols come first in the list', every.slice(0, patrols.length).every((e, i) => e === patrols[i]));
for (const e of duty) {
  const least = Math.min(...old.filter(x => x.chapter === e.chapter).map(x => x.reward.cash)),
    like = patrols.map(x => x.reward.cash);
  ok(`${e.id} pays like a patrol`, e.reward.cash >= least && e.reward.cash <= Math.max(...like) * 1.5, `${e.reward.cash}, chapter from ${least}, patrols ${like.join(' ')}`);
  if (e.duty !== 'join') ok(`${e.id} times`, e.times[0] < e.times[1] && e.times[1] < e.times[2], e.times.join(' '));
}
for (const e of duty.filter(e => e.duty === 'lone')) {
  // `dist` metres on they are about to go into one (300 m long, js/road.js TUN)
  const at = where(gOf(e.di, e.s) + e.dist);
  ok(`${e.id} ends before a tunnel`, at[1] > at[2] - 400 && at[1] < at[2] - 290, `${['Roppongi', 'Shinjuku', 'Tokyo Bay'][at[0]]} ${at[1].toFixed(0)}, to ${e.out.name}`);
  ok(`${e.id} has a runaway with tools against you`, e.runners.length === 1 && e.tools[0].length && e.tools[0].every(t => ['jammer', 'pulse'].includes(t)) && e.grit < 1);
}
for (const e of duty.filter(e => e.duty === 'call')) {
  const r = route({ road: e.road || RING[e.di], s: e.s, dir: 1 }, e.to);
  ok(`${e.id} is as long as its way`, r && Math.abs(r.len - e.dist) < 60, `${e.dist}, way ${r?.len.toFixed(0)}`);
}
for (const e of duty.filter(e => e.duty === 'join')) {
  ok(`${e.id} asks for some of them`, e.target[0] >= 1 && e.target[0] < e.target[1] && e.target[1] < e.target[2] && e.target[2] <= e.racers.length && e.racers.length <= 6 && new Set(e.racers).size === e.racers.length, `${e.target.join(' ')} of ${e.racers.length}`);
  for (const b of e.raid.blocks) {
    const [, s, len] = where(gOf(e.di, e.s) + b.at);
    ok(`${e.id} road block at ${b.at} is clear of the tunnels`, s > 330 && s < len - 330 && b.at < e.dist - 250, s.toFixed(0));
  }
}
const names = EVENTS.flatMap(e => e.rivals || []);
ok('nobody of the story is stopped', duty.every(e => !e.rivals?.length && ![...(e.runners || []), ...(e.racers || [])].some(id => names.includes(id) || RIVALS[id])));
// rank: from the medals alone
const w = new Career();
w.pickStarter('tsubame');
ok('rank 1 with nothing', F.rank(w.state, every) === 1 && F.UNITS.filter((u, i) => F.open(w.state, i, every)).length === 1);
const kept = JSON.stringify(w.state);
let last = 1,
  steps = true;
const seen = [];
for (const e of every)
  for (const medal of ['bronze', 'silver', 'gold']) {
    w.state.done[e.id] = { medal, best: 60 };
    const r = F.rank(w.state, every);
    if (r < last || r > last + 1) steps = false;
    last = r;
    seen.push(r);
  }
ok('one rank at a time, up to 10', steps && last === 10, seen.join(' '));
ok('every patrol in bronze is not rank 10', (() => (every.forEach(e => (w.state.done[e.id].medal = 'bronze')), F.rank(w.state, every)))() < 10);
ok('nothing new in the save', Object.keys(new Career(JSON.parse(kept)).state).every(k => k in JSON.parse(kept)) && !('rank' in w.state));
// what somebody had before the ranks stays: the old rule was a number of medals
for (let n = 0; n <= patrols.length; n++) {
  const st = { done: Object.fromEntries(patrols.slice(0, n).map(e => [e.id, { medal: 'bronze', best: 1 }])) };
  ok(`${n} bronze medals open what they always did`, F.UNITS.every((u, i) => !(u.need <= n) || F.open(st, i, every)), F.UNITS.filter((u, i) => F.open(st, i, every)).map(u => u.id).join(' ') + ', rank ' + F.rank(st, every));
}
for (const id of POLICE) {
  const at = [1, 4, 7, 10].map(r => F.better(TOOLS[id], {}, r, id));
  ok(`${id} gets no worse with rank, and rests longer than it works`, at.every((t, i) => !i || (t.cool <= at[i - 1].cool && t.time >= at[i - 1].time && t.range >= at[i - 1].range)) && at[3].cool > (id === 'tracker' ? 25 : at[3].time) && at[0] === TOOLS[id], at.map(t => t.cool.toFixed(0)).join(' '));
}
console.log(bad ? `FAILED ${bad}` : 'ok');
process.exit(bad ? 1 : 0);
