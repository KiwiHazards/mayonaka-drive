// The last train, in Node: the timetable, the doors, the hold, what a rewind forgets, and the events' own figures. Exits with 1.
import * as T from '../js/train.js';
import { STATIONS, PLAN, STOPS, at } from '../js/districts/tracks.js';
import { EVENTS, Career } from '../js/career.js';
import * as dawn from '../js/dawn.js';
import { TUN } from '../js/road.js';

let bad = 0;
const sorted = o => JSON.stringify(o, Object.keys(o || {}).sort()); // the order of keys means nothing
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

  // the timetable, with a made-up reference driver at 45 m/s, and drivers who keep up with it or not
  const par = x => x.dist / 45 + 1,
    legs = T.timetable(e, par),
    ref = T.legTimes(e, par);
  ok(legs.length === d.length && legs.every(c => c > T.DWELL + T.HOLD), `${e.id}: each station waits ${legs.join(' ')} s`);
  for (const pace of [0.85, 1, 1.2, null]) {
    const run = new T.Run(d, legs, ref);
    // null: nobody arrives at all
    let t = 0,
      last = null,
      jump = 0,
      back = false,
      stood = 0;
    const made = [];
    if (pace)
      d.forEach((_, i) => {
        run.made = made.slice();
        made.push((i ? run.leaves(i - 1) : 0) + Math.min(legs[i] - 0.1, pace * ref[i]));
      });
    run.made = made;
    for (let i = 0; i < d.length; i++) {
      const shut = run.shuts(i);
      if (i) ok(run.close(i) === run.leaves(i - 1) + legs[i], `${e.id} ${pace}: station ${i + 1} counts from the train leaving`);
      if (pace) ok(Math.abs(run.leaves(i) - made[i] - Math.min(T.GO, shut - made[i])) < 1e-9, `${e.id} ${pace}: leaves ${T.GO} s after you`);
    }
    for (t = 0; t < run.shuts(d.length - 1) + 5; t += 1 / 60) {
      const n = run.nose(t);
      if (last != null) {
        if (n < last - 1e-6) back = true;
        jump = Math.max(jump, n - last);
      }
      if (run.doors(t) === 1) stood++;
      last = n;
    }
    ok(!back && jump * 60 < T.TOP + 1, `${e.id} ${pace}: the train only goes forward, never jumps (at most ${(jump * 60).toFixed(0)} m/s)`);
    if (!pace)
      for (let i = 0; i < d.length; i++) {
        const t = run.shuts(i) - 2;
        ok(Math.abs(run.nose(t) - d[i] - T.STOP) < 0.01 && run.doors(t) === 1, `${e.id}: late, and it stands at station ${i + 1} with its doors open`);
        ok(run.doors(run.shuts(i) + 0.02) === 0 && run.nose(run.shuts(i) + 4) > d[i] + T.STOP + 5, `${e.id}: then it leaves`);
      }
    // what the clock says is all there is: the same with what is still to come taken away
    const half = run.shuts(1) - 1,
      early = new T.Run(d, legs, ref);
    early.made = made.filter(m => m <= half);
    ok(early.nose(half) === run.nose(half) && early.doors(half) === run.doors(half), `${e.id} ${pace}: nothing later than the clock counts`);
    const q = [5, 15, 25, 35].map(x => run.nose(x));
    ok([35, 25, 15, 5].map(x => run.nose(x)).reverse().join() === q.join(), `${e.id} ${pace}: the same whichever way it is asked`);
  }
}

// reaching, missing, holding, and going back in time
const run = () => new T.Run([1000, 2000], [20, 20]);
let r = run();
ok(r.step(10, 500) === null && r.step(18, 1000)?.made === 0 && r.made[0] === 18, 'a station is made in time');
ok(r.spare(0) === 2 && r.early === 2 && r.close(1) === 39.5, 'two seconds early, and the next counts from 1.5 s later');
ok(r.step(38, 2000)?.made === 1 && r.done && r.early === 3.5, 'and the last one');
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

// what a save gets: nothing new, only the usual entries for an event, and all of it comes back after loading
const s1 = new Career();
s1.pickStarter('tsubame');
s1.state.done.final = { medal: 'gold', best: 100 };
for (const e of trains) {
  s1.ended(e.id, { won: true, time: 90, score: e.target[2] + 0.3, place: null });
  s1.ended(e.id, { won: false, time: 40, score: 3, place: null });
}
const text = JSON.stringify(s1.state),
  s2 = new Career(JSON.parse(text));
for (const e of trains) {
  ok(JSON.stringify(s2.state.done[e.id]) === JSON.stringify(s1.state.done[e.id]) && s2.state.done[e.id].medal === 'gold', `${e.id}: medal and best come back`);
  ok(sorted(s2.state.notes?.[e.id]) === sorted(s1.state.notes[e.id]), `${e.id}: notes come back ${sorted(s2.state.notes?.[e.id])}`);
}
s1.state.dawn = { train2: 50 };
ok(new Career(JSON.parse(JSON.stringify(s1.state))).state.dawn?.train2 === 50, 'a dawn target comes back');
ok(JSON.stringify(new Career().state).includes('train') === false, 'a new save has nothing of the trains');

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
