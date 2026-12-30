// node tools/patrol.mjs : the hot pursuit pack without a browser: its events, the tools from the bar, saves good and broken. Exits with 1.
import { Career, EVENTS } from '../js/career.js';
import { TOOLS, SHELF, POLICE, cleanTools } from '../js/toolbox.js';
import { ROAD } from '../js/net.js';
import * as dawn from '../js/dawn.js';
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
console.log(bad ? `FAILED ${bad}` : 'ok');
process.exit(bad ? 1 : 0);
