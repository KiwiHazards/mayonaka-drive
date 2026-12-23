// node tools/quality.mjs [OLD_REPO_DIR] : the quality controller fed made-up frame times, and the same driving at 30, 60 and
// 120 steps a second (with a second folder: that its spread is no wider than the older build's). Exits with 1 on a failure.
import { resolve } from 'path';
import { Quality, PER_LEVEL } from '../js/quality.js';

let bad = 0;
const ok = (x, what) => (console.log(x ? 'ok  ' : 'BAD ', what), x || bad++);
const make = (o = {}) => new Quality({ storage: false, ...o });
/** Run for sec seconds. cost(level, t) gives seconds a frame would take to make; the screen rounds it up to its beat. */
function run(q, sec, cost, { hz = 60, camp = false, idle = false, t0 = 0, vsync = true } = {}) {
  const log = [];
  let t = t0;
  while (t < t0 + sec) {
    let raw = cost(q.level, t);
    if (vsync) raw = Math.max(1, Math.ceil(raw * hz - 0.05)) / hz;
    if (q.saver) raw = Math.max(raw, q.every / hz);
    q.beat(raw * 1000);
    t += raw;
    if (q.frame(raw, { camp, idle })) log.push([+(t - t0).toFixed(1), q.level]);
  }
  return log;
}
const fixed = ms => () => ms / 1000,
  by = list => L => list[L] / 1000,
  path = log => log.map(x => x[1]).join(' ');

let q = make(), log = run(q, 600, fixed(10));
ok(!log.length && q.level === 0, 'steady fast: never moves');
q = make({ start: 1 });
log = run(q, 600, fixed(10));
ok(!log.length && q.level === 1, 'a touch screen that is fast stays at its starting level, as before');

q = make();
log = run(q, 120, fixed(45));
ok(path(log) === '1 2 3' && log[0][0] > 2.5 && log[0][0] < 5, `steady slow, casual: 1 2 3, first after ${log[0]?.[0]} s`);
q = make();
log = run(q, 120, fixed(45), { camp: true });
ok(path(log) === '1 2 3 4 5', 'steady slow, campaign: down to 5 (' + path(log) + ')');
q.frame(1 / 60, { camp: false });
ok(q.level === 3, 'back to casual: held at 3');

// a machine that is fine two levels down
q = make();
log = run(q, 1800, by([33, 30, 16, 14, 12, 10]));
const ups = log.filter((x, i) => i && x[1] < log[i - 1][1]).map(x => x[0]);
const gaps = ups.slice(1).map((t, i) => t - ups[i]);
ok(q.level === 2 && ups.length >= 3 && ups.length <= 8, `fine at level 2: ${ups.length} tries upwards in 30 minutes (at ${ups.join(', ')} s)`);
ok(gaps.every((g, i) => !i || g >= gaps[i - 1] - 0.5), 'each try waits longer than the one before');

// frames around the line, unevenly
let r = 7;
const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
q = make();
log = run(q, 900, () => (23 + rnd() * 6) / 1000, { vsync: false });
ok(log.every((x, i) => !i || x[1] >= log[i - 1][1]), 'border line, no beat: only ever settles down (' + path(log) + ')');
q = make();
log = run(q, 900, () => (rnd() < 0.45 ? 30 : 15) / 1000);
ok(log.length <= 3, `border line, missing the beat half the time: ${log.length} changes`);

q = make();
let n = 0;
log = run(q, 600, () => (++n % 60 ? 15 : 120) / 1000);
ok(!log.length, 'a hitch every second: stays');
q = make();
run(q, 8, fixed(45));
n = 0;
log = run(q, 200, () => (++n % 60 ? 12 : 90) / 1000);
ok(q.level === 0, 'and can still climb back with hitches (' + path(log) + ')');

q = make();
log = run(q, 60, fixed(700)).concat(run(q, 60, fixed(45), { idle: true }));
ok(!log.length, 'loading, a hidden tab, menus, photo mode: nothing counts');
q = make();
run(q, 2, fixed(45));
run(q, 1, fixed(16), { idle: true });
log = run(q, 2.5, fixed(45));
ok(!log.length, 'slow time from before a menu is forgotten');

for (const hz of [60, 90, 120, 144]) {
  q = make();
  log = run(q, 60, fixed(3), { hz });
  ok(q.hz === hz && !log.length, `${hz} Hz screen found, fast machine stays`);
}
q = make();
run(q, 6, fixed(45), { hz: 120 });
log = run(q, 120, fixed(14), { hz: 120 });
ok(q.level === 0, '120 Hz screen held at 60 frames: climbs back');
q = make();
run(q, 6, fixed(45), { hz: 144 });
log = run(q, 120, fixed(24), { hz: 144, vsync: false });
ok(!log.some((x, i) => i && x[1] < log[i - 1][1]), 'under 60 and over 38: stays where it is');

// a phone getting hot: everything costs more as time goes on, then it cools
q = make({ start: 1 });
const heat = t => (t < 60 ? 1 : t < 300 ? 1 + (t - 60) / 240 : t < 600 ? 2 : 1),
  phone = (L, t) => ([22, 15, 13, 11, 9, 8][L] * heat(t)) / 1000;
log = run(q, 600, phone, { camp: true });
const hot = q.level;
ok(hot >= 3 && log.length <= 14, `hot phone: down to ${hot}, ${log.length} changes in 10 minutes (${path(log)})`);
log = run(q, 1500, phone, { camp: true, t0: 600 });
ok(q.level === 1, `cooled: back to 1 (${path(log)})`);

// a phone saving power gives every page 30 frames a second, however little there is to draw
const held = f => (L, t) => Math.max(1 / 30, f(L, t));
q = make({ start: 1 });
log = run(q, 600, held(fixed(9)), { camp: true });
ok(q.level === 1 && path(log) === '2 3 4 5 1', `held at 30 by the phone: finds out and goes back to 1 (${path(log)}, after ${log.at(-1)?.[0]} s)`);
log = run(q, 300, fixed(9), { camp: true });
ok(q.level === 1 && !log.length && !q.capped, 'the limit lifted: nothing changes');
q = make({ start: 1 });
log = run(q, 900, held(by([70, 60, 50, 30, 25, 24])), { camp: true });
ok(q.level === 3 && log.length <= 14, `held at 30 and slow besides: settles at the level that makes 30 (${path(log)})`);
q = make({ start: 1 });
log = run(q, 600, by([60, 50, 40, 32, 28, 25]), { camp: true });
ok(q.level <= 3 && log.length <= 14, `never faster than 30 at any level: the best picture that makes 30 (${path(log)})`);

// battery saver
for (const [hz, every] of [[60, 2], [90, 3], [120, 4], [144, 5]]) {
  q = make();
  run(q, 5, fixed(2), { hz });
  q.setSaver(true);
  let last = 0;
  const gapsMs = new Set();
  for (let k = 1; k < 2000; k++) {
    const now = (k * 1000) / hz + (rnd() - 0.5) * 1.5; // an uneven clock
    if (q.skip(now - last)) continue;
    if (last) gapsMs.add(Math.round((now - last) / (1000 / hz)));
    last = now;
  }
  ok(q.every === every && [...gapsMs].join() === String(every), `battery saver at ${hz} Hz: every ${every}th refresh (${(hz / every).toFixed(1)} a second)`);
}
q = make();
q.saver = true;
log = run(q, 120, fixed(12));
ok(!log.length, 'battery saver on a fast machine: 30 frames a second is not slow');
log = run(q, 30, fixed(55));
ok(q.level === 3, 'battery saver on a slow one: still steps down');

q = make();
q.set('high');
log = run(q, 30, fixed(60));
ok(q.level === 0 && !log.length, 'High: stays at 0 however slow');
q.set('low');
run(q, 1, fixed(16));
ok(q.level === 3, 'Low: casual 3');
run(q, 1, fixed(16), { camp: true });
ok(q.level === 5, 'Low: campaign 5');
q.set('auto');
ok(q.level === 0, 'Auto again: from the start');

// storage
const box = {};
globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => (box[k] = v) };
q = new Quality();
ok(q.mode === 'auto' && !q.saver, 'nothing stored: auto, saver off');
q.set('low');
q.setSaver(true);
q = new Quality();
ok(q.mode === 'low' && q.saver, 'remembered');
for (const junk of ['{', 'null', '7', '"x"', '{"q":"ultra","saver":"yes"}', '{"q":{},"saver":1}']) {
  box['mayonaka.quality'] = junk;
  q = new Quality();
  if (q.mode !== 'auto' || q.saver) ok(false, 'bad stored value ' + junk);
}
globalThis.localStorage = { getItem: () => { throw 1; }, setItem: () => { throw 1; } };
q = new Quality();
q.set('high');
ok(q.mode === 'high', 'bad values and blocked storage are harmless');
ok(PER_LEVEL.length === 6 && PER_LEVEL.every(o => Object.keys(o).join() === Object.keys(PER_LEVEL[0]).join()), 'every level sets the same things');

// the same driving at different frame rates
const load = async d => ({ ...(await import(resolve(d, 'js/drive.js'))), ...(await import(resolve(d, 'js/career.js'))) });
async function spread(dir) {
  const A = await load(dir),
    env = { curve: s => Math.sin(s / 90) / 260, half: 1e9, wet: 0, draft: 0 },
    at = t => ({ steer: t % 8 < 2 ? 0.4 : t % 8 < 4 ? -0.4 : 0, gas: t % 12 < 9 ? 1 : 0, brake: t % 12 > 10 ? 1 : 0, hand: 0, nos: 0 });
  return A.CAR_IDS.map(id => {
    const end = [30, 60, 120].map(hz => {
      const b = new A.Body(A.specOf(id, {}));
      for (let k = 0; k < 20 * hz; k++) b.step(1 / hz, at(Math.floor((k / hz) * 30) / 30), env);
      return [b.s, b.lat, b.speed];
    });
    return [0, 1, 2].map(i => Math.max(...end.map(e => e[i])) - Math.min(...end.map(e => e[i])));
  });
}
const worst = l => [0, 1, 2].map(i => Math.max(...l.map(x => x[i])));
const here = new URL('..', import.meta.url).pathname,
  now = worst(await spread(here));
const text = w => `${w[0].toFixed(2)} m along, ${w[1].toFixed(2)} m across, ${w[2].toFixed(2)} m/s`;
if (process.argv[2]) {
  const was = worst(await spread(process.argv[2]));
  ok(now.every((v, i) => v <= was[i] + 1e-9), `20 s of driving at 30, 60 and 120 a second: spread ${text(now)} (before: ${text(was)})`);
} else console.log('spread after 20 s at 30, 60 and 120 a second:', text(now));
process.exit(bad ? 1 : 0);
