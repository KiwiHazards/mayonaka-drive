// The last train, in Node: the timetable, the doors, the hold, what a rewind forgets, and the events' own figures. Exits with 1.
import * as T from '../js/train.js';
import { STATIONS, PLAN, STOPS, at } from '../js/districts/tracks.js';
import { EVENTS, Career } from '../js/career.js';
import * as dawn from '../js/dawn.js';
import { TUN } from '../js/road.js';

let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + what);
};
const LEN = [2220, 2520, 2580];
const trains = EVENTS.filter(e => e.type === 'train'),
  starts = { train2: 2, train3: 3, train4: 4 };

ok(trains.length === 3 && trains.every(e => e.chapter === starts[e.id]), 'three lines, chapters 2, 3 and 4');
for (const e of trains) {
  const line = T.LINES[e.line],
    d = T.distances(e);
  ok(e.line === e.id && d.length === e.stations && d.length >= 3 && d.length <= 5, `${e.id}: ${d.length} stations`);
  ok(d[d.length - 1] === e.dist, `${e.id}: dist ${e.dist} is the last station (${d[d.length - 1]})`);
  ok(
    d.every((x, i) => x - (d[i - 1] || 0) > 400),
    `${e.id}: every leg is more than 400 m`,
  );
  ok(e.late && e.beside, `${e.id}: needed for nothing`);
  const others = EVENTS.filter(x => x.chapter === e.chapter && x.type !== 'train');
  ok(e.reward.cash >= Math.min(...others.map(x => x.reward.cash)), `${e.id}: pays ${e.reward.cash}, no less than the cheapest of its chapter`);
  ok(e.reward.fans >= Math.min(...others.map(x => x.reward.fans)), `${e.id}: fans no less either`);
  ok(e.target[0] === 1 && e.target[1] > 1 && e.target[2] > e.target[1], `${e.id}: medals ${e.target}`);
  ok(dawn.target(e, 0)?.value > e.target[2], `${e.id}: has a dawn target`);

  // the timetable, with a made-up reference driver at 45 m/s
  const close = T.timetable(e, x => x.dist / 45 + 1),
    run = new T.Run(d, close);
  ok(
    close.every((c, i) => c > (close[i - 1] || 0) + T.DWELL + T.HOLD),
    `${e.id}: doors close in order ${close.join(' ')}`,
  );
  let last = 0,
    jump = 0,
    back = false;
  for (let t = 0; t < close.at(-1) + 5; t += 1 / 60) {
    const n = run.nose(t);
    if (n < last - 1e-6) back = true;
    if (t) jump = Math.max(jump, n - last);
    last = n;
  }
  ok(!back && jump < 2, `${e.id}: the train only goes forward, at most ${(jump * 60).toFixed(0)} m/s`);
  for (let i = 0; i < d.length; i++) {
    const t = close[i] - T.DWELL / 2;
    ok(Math.abs(run.nose(t) - d[i] - T.STOP) < 0.01 && run.doors(t) === 1, `${e.id}: stands at station ${i + 1} with its doors open`);
    ok(run.doors(close[i] + 0.02) === 0, `${e.id}: and they are shut when the time is up`);
  }
}

// reaching, missing, holding, and going back in time
const run = () => new T.Run([1000, 2000], [20, 40]);
let r = run();
ok(r.step(10, 500) === null && r.step(18, 1000)?.made === 0 && r.made[0] === 18, 'a station is made in time');
ok(r.spare(0) === 2 && r.early === 2, 'two seconds early');
ok(r.step(39, 2000)?.made === 1 && r.done && r.early === 3, 'and the last one');
r = run();
ok(r.step(19.99, 700) === null && r.step(20.01, 700)?.missed === 0, 'missed when far off');
r = run();
ok(r.step(20.01, 1000 - T.CLOSE + 1) === null && r.shuts(0) === 20 + T.HOLD, 'the doors are held a second for somebody close');
ok(r.step(20.8, 1001)?.made === 0, 'and they get in');
r = run();
r.step(20.01, 990);
ok(r.step(20 + T.HOLD + 0.02, 990)?.missed === 0, 'but not for longer');
r = run();
r.step(18, 1000);
r.step(21, 1100);
r.step(15, 800); // gone back
ok(r.made.length === 0 && r.step(19, 1000)?.made === 0 && r.made[0] === 19, 'a rewind forgets the station and it counts again');
r = run();
r.step(20.01, 990);
r.step(12, 700);
ok(r.held[0] == null && r.shuts(0) === 20, 'and forgets held doors');
const a = run(),
  nose = [5, 15, 25, 35].map(t => a.nose(t));
ok([35, 25, 15, 5].map(t => a.nose(t)).reverse().join() === nose.join(), 'where the train is depends on the clock alone');

// medals: seconds early, and nothing for a missed train
const c = new Career(),
  ev = trains[0];
c.state.cash = 0;
const medal = (pts, won) => {
  c.state.done = {};
  return c.finish(ev.id, { won, time: 90, score: pts, place: null }).medal;
};
ok(medal(0, false) === null && medal(30, false) === null, 'a missed train is no medal');
ok(medal(0.4, true) === null, 'under a second early is no medal');
ok(medal(3, true) === 'bronze' && medal(ev.target[1], true) === 'silver' && medal(ev.target[2], true) === 'gold', 'bronze, silver, gold by seconds');

// the line itself
ok(PLAN.length === 3 && PLAN.every((p, di) => p.way.length / 2 >= (LEN[di] - 2 * TUN) / p.step), 'a plan for each district, portal to portal');
for (let di = 0; di < 3; di++) {
  let steep = 0,
    swerve = 0;
  for (let s = TUN + 8; s < LEN[di] - TUN - 8; s += 4) {
    const p = at(di, s),
      q = at(di, s + 4);
    swerve = Math.max(swerve, Math.abs(q[0] - p[0]) / 4);
    steep = Math.max(steep, Math.abs(q[1] - p[1]) / 4);
  }
  ok(swerve <= 0.5 && steep <= 0.5, `district ${di}: across ${swerve.toFixed(2)} and up ${steep.toFixed(2)} a metre at most`);
  ok(
    STOPS[di].every(s => s > TUN + 70 && s < LEN[di] - TUN - 30),
    `district ${di}: platforms clear of the tunnels`,
  );
}
ok(Object.values(STATIONS).every(q => q.jp && q.name), 'every station has both names');

console.log(bad ? `${bad} FAILED` : 'all good');
process.exit(bad ? 1 : 0);
